import { useInfiniteQuery, UseInfiniteQueryOptions, QueryKey } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const PAGE_SIZE = 20;

interface FetchPageParams {
    pageParam: number;
    queryKey: QueryKey;
}

// Função genérica para buscar uma página de dados do Supabase
const fetchPage = async <T,>(
    tableName: string, 
    pageParam: number, 
    selectFields: string, 
    filters: (query: any) => any,
    orderBy: string = 'created_at',
    ascending: boolean = false
): Promise<{ data: T[]; nextPage: number | undefined; totalCount: number }> => {
    
    const start = pageParam * PAGE_SIZE;
    const end = start + PAGE_SIZE - 1;
    
    let query = supabase
        .from(tableName)
        .select(selectFields, { count: 'exact' });
        
    // Aplica filtros personalizados
    query = filters(query);
    
    // Aplica ordenação e paginação
    query = query
        .order(orderBy, { ascending: ascending })
        .range(start, end);

    const startTime = performance.now();
    const { data, error, count } = await query;
    const endTime = performance.now();
    
    console.log(`[Fetch Page] ${tableName} Page ${pageParam}: ${data?.length} items in ${(endTime - startTime).toFixed(2)}ms`);

    if (error) {
        console.error(`Supabase Error (${tableName} Page ${pageParam}):`, error.message);
        // Não lançamos o erro aqui para evitar que o React Query trave, mas o logamos.
        // O componente deve lidar com o estado de erro.
        throw new Error(error.message);
    }
    
    const totalCount = count ?? 0;
    const hasNextPage = end < totalCount - 1;

    return {
        data: data as T[],
        nextPage: hasNextPage ? pageParam + 1 : undefined,
        totalCount: totalCount,
    };
};

/**
 * Hook para implementar Infinite Scroll com paginação do Supabase.
 * @param queryKey Chave da query.
 * @param tableName Nome da tabela.
 * @param selectFields Campos a serem selecionados.
 * @param filters Função para aplicar filtros adicionais (e.g., .eq('status', 'Active')).
 * @param orderBy Coluna para ordenação.
 * @param ascending Ordem ascendente ou descendente.
 */
export const useInfiniteScroll = <T,>(
    queryKey: QueryKey,
    tableName: string,
    selectFields: string,
    filters: (query: any) => any = (query) => query,
    orderBy: string = 'created_at',
    ascending: boolean = false,
    options?: Omit<UseInfiniteQueryOptions<any, Error, T[], T[], QueryKey>, 'queryKey' | 'queryFn' | 'initialPageParam' | 'getNextPageParam'>
) => {
    return useInfiniteQuery<any, Error, T[], QueryKey>({
        queryKey,
        queryFn: ({ pageParam = 0 }) => 
            fetchPage<T>(tableName, pageParam, selectFields, filters, orderBy, ascending),
        initialPageParam: 0,
        getNextPageParam: (lastPage) => lastPage.nextPage,
        // CORREÇÃO: O seletor deve retornar um objeto com a chave 'pages' contendo o array achatado
        select: (data) => ({
            pages: data.pages.flatMap(page => page.data),
            pageParams: data.pageParams,
            totalCount: data.pages[0]?.totalCount ?? 0,
        }),
        staleTime: 1000 * 60 * 5, // 5 minutos de cache
        ...options,
    });
};