import React, { useState, useMemo } from 'react';
import { useParams, useNavigate, Link, useLocation } from 'react-router-dom';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Star, ShoppingCart, Heart, CheckCircle, Share2 } from 'lucide-react';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import ProductCard from '@/components/ProductCard';
import AddReviewForm from '@/components/AddReviewForm';
import { formatMetical } from '@/lib/formatters';
import ReviewSummary from '@/components/ReviewSummary';
import SEO from '@/components/SEO'; // Importado
import { share, NativeFeatureException, NativeFeatureError } from '@/services/nativeFeatures';
import { isRunningInApp } from '@/utils/platform';
import { toast } from 'sonner';

const ProductPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { products, reviews, addToCart, toggleFavorite, favorites } = useMarketplace();
  
  const product = products.find(p => p.id === id);
  // Filtra reviews APROVADOS para este produto
  const productReviews = reviews.filter(r => r.product_id === id && r.status === 'Approved');

  const [quantity, setQuantity] = useState(1);
  const isNativeApp = isRunningInApp();

  const currentPrice = product?.price || 0;
  
  const averageRating = useMemo(() => {
    if (productReviews.length === 0) return 0;
    const total = productReviews.reduce((sum, r) => sum + r.rating, 0);
    return total / productReviews.length;
  }, [productReviews]);


  // Produtos Relacionados (mesma categoria, excluindo o produto atual)
  const relatedProducts = useMemo(() => {
    if (!product) return [];
    return products
      .filter(p => p.category_id === product.category_id && p.id !== product.id) // Usando category_id
      .slice(0, 4);
  }, [products, product]);


  if (!product) {
    return <div className="text-center py-12">Produto não encontrado.</div>;
  }

  const handleBuyClick = () => {
    // 1. Adiciona ao carrinho
    addToCart(product, quantity);
    // 2. Redireciona para o CARRINHO para confirmação
    navigate('/cart');
  };

  const handleShare = async () => {
    try {
      const productUrl = `${window.location.origin}/product/${product.id}`;
      await share({
        title: product.title,
        text: `Confira ${product.title} por ${formatMetical(currentPrice)}!`,
        url: productUrl,
      });
    } catch (error) {
      if (error instanceof NativeFeatureException) {
        if (error.code === NativeFeatureError.USER_CANCELLED) {
          // User cancelled, no need to show error
        } else if (error.code === NativeFeatureError.FEATURE_UNAVAILABLE) {
          // Fallback: copy to clipboard
          const productUrl = `${window.location.origin}/product/${product.id}`;
          navigator.clipboard.writeText(productUrl);
          toast.success('Link copiado para a área de transferência!');
        } else {
          toast.error('Erro ao compartilhar: ' + error.message);
        }
      } else {
        toast.error('Erro ao compartilhar produto');
      }
    }
  };

  const isFavorite = favorites.includes(product.id);
  
  // Verifica se o produto está indisponível
  const isUnavailable = product.status !== 'Active' || product.stock <= 0;

  return (
    <div className="space-y-10">
      <SEO 
        title={product.title} 
        description={product.description || `Compre ${product.title} por ${formatMetical(currentPrice)} na MozCodes.`}
        pathname={location.pathname}
      />
      
      <div className="grid md:grid-cols-2 gap-10">
        {/* Coluna Esquerda: Imagem e Detalhes */}
        <div>
          <img
            src={product.thumbnail_url || '/placeholder.svg'}
            alt={product.title}
            className="w-full h-96 object-cover rounded-lg shadow-lg"
            loading="lazy"
          />
          <div className="mt-6">
            <h2 className="text-3xl font-bold mb-2">{product.title}</h2>
            <div className="flex items-center space-x-2 mb-4">
              <div className="flex items-center">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={cn("h-5 w-5", i < Math.round(averageRating) ? "fill-yellow-400 text-yellow-400" : "text-gray-300")}
                  />
                ))}
              </div>
              <span className="text-sm text-muted-foreground">({productReviews.length} avaliações)</span>
            </div>
            <p className="text-xl md:text-2xl font-extrabold text-primary mb-4">{formatMetical(currentPrice)}</p>
            <p className="text-muted-foreground">{product.description}</p>
            
            {isUnavailable && (
                <div className="mt-4 p-3 bg-destructive/10 border border-destructive text-destructive rounded-md font-semibold">
                    Produto Indisponível ou Esgotado.
                </div>
            )}
          </div>
        </div>

        {/* Coluna Direita: Opções de Compra e Ações */}
        <Card className="p-6 sticky top-20 h-fit">
          <CardTitle className="mb-4">Finalizar Compra</CardTitle>
          <Separator className="mb-4" />

          <div className="flex items-center space-x-4 mb-6">
            <Label htmlFor="quantity" className="text-base font-semibold">Quantidade:</Label>
            <Input
              id="quantity"
              type="number"
              min="1"
              value={quantity}
              onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
              className="w-20 text-center"
              disabled={isUnavailable}
            />
          </div>

          <div className="flex flex-col space-y-3">
            <Button size="lg" onClick={handleBuyClick} className="w-full" disabled={isUnavailable}>
              <ShoppingCart className="mr-2 h-4 w-4" /> Adicionar ao Carrinho
            </Button>
            <Button variant="ghost" onClick={() => toggleFavorite(product.id)} className="w-full">
              <Heart className={cn("mr-2 h-4 w-4", isFavorite ? "fill-red-500 text-red-500" : "text-gray-500")} />
              {isFavorite ? "Remover dos Favoritos" : "Adicionar aos Favoritos"}
            </Button>
            {isNativeApp && (
              <Button variant="outline" onClick={handleShare} className="w-full">
                <Share2 className="mr-2 h-4 w-4" />
                Compartilhar Produto
              </Button>
            )}
          </div>
        </Card>
      </div>

      {/* Descrição Completa */}
      <section>
        <h3 className="text-2xl font-bold mb-4">Descrição Detalhada</h3>
        <p className="text-gray-700 dark:text-gray-300 whitespace-pre-line">
          {product.long_description}
        </p>
      </section>

      {/* Reviews e Comentários */}
      <section>
        <h3 className="text-2xl font-bold mb-4">Avaliações de Clientes ({productReviews.length})</h3>
        
        <ReviewSummary reviews={productReviews} averageRating={averageRating} />
        
        <AddReviewForm productId={product.id} />
        <div className="space-y-4 mt-6">
          {productReviews.length > 0 ? (
            productReviews.map(review => (
              <Card key={review.id}>
                <CardContent className="p-4">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center space-x-2">
                      <span className="font-semibold">{review.users_profiles?.full_name || 'Usuário'}</span>
                      <div className="flex">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={cn("h-4 w-4", i < review.rating ? "fill-yellow-400 text-yellow-400" : "text-gray-300")}
                          />
                        ))}
                      </div>
                    </div>
                    <span className="text-xs text-muted-foreground">{new Date(review.created_at).toLocaleDateString()}</span>
                  </div>
                  <p className="text-sm">{review.comment}</p>
                  {review.status === 'Approved' && (
                    <div className="flex items-center text-xs text-green-600 mt-2">
                        <CheckCircle className="h-3 w-3 mr-1" /> Review Aprovado
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          ) : (
            <p className="text-muted-foreground">Seja o primeiro a avaliar este produto!</p>
          )}
        </div>
      </section>
      
      {/* Produtos Relacionados */}
      {relatedProducts.length > 0 && (
        <section>
          <h3 className="text-2xl font-bold mb-4">Produtos Relacionados</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {relatedProducts.map(p => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default ProductPage;