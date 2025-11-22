import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useMarketplace } from "@/context/MarketplaceContext";
import { signupWithEmail } from "@/utils/auth";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { sendEmailNotification } from "@/utils/email"; 
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { User, Zap } from "lucide-react";

interface SignupFormProps {
  onSuccess: (role: 'user' | 'admin') => void;
}

const SignupForm: React.FC<SignupFormProps> = ({ onSuccess }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [selectedRole, setSelectedRole] = useState<'user' | 'affiliate'>('user');
  const [isLoading, setIsLoading] = useState(false);
  
  const { refetchAllData } = useMarketplace();

  const generateAffiliateCode = (fullName: string) => {
    // Formato: [PrimeiroNome][UltimoNome][3 digitos aleatórios]
    const parts = fullName.toLowerCase().split(' ').filter(p => p.length > 0);
    let base = '';
    if (parts.length > 1) {
        base = parts[0].substring(0, 4) + parts[parts.length - 1].substring(0, 4);
    } else if (parts.length === 1) {
        base = parts[0].substring(0, 8);
    } else {
        base = 'user';
    }
    // Remove caracteres não alfanuméricos e limita a 8 caracteres
    base = base.replace(/[^a-z0-9]/g, '').substring(0, 8);
    const randomDigits = Math.random().toString(36).substring(2, 5).toUpperCase();
    return (base + randomDigits).toUpperCase();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    if (!name) {
      toast.error("Por favor, insira seu nome.");
      setIsLoading(false);
      return;
    }
    
    try {
      // 1. Cria a conta de autenticação (sempre com role 'user' no auth.users)
      await signupWithEmail(email, password, name);
      
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session) {
        const authUid = session.user.id;
        
        // 2. Copia o referrer_id do auth.users metadata para users_profiles
        const referrerId = session.user.user_metadata?.referrer_id || null;
        if (referrerId) {
            // Atualiza o users_profiles com o referrer_id
            const { error: profileUpdateError } = await supabase
                .from('users_profiles')
                .update({ referrer_id: referrerId })
                .eq('auth_uid', authUid);
                
            if (profileUpdateError) {
                console.error("Erro ao atualizar referrer_id no perfil:", profileUpdateError);
            } else {
                console.log(`Referrer ID ${referrerId} copiado para users_profiles`);
            }
        }
        
        // 3. Se for Afiliado, cria o cupom e o registro na tabela 'affiliates'
        if (selectedRole === 'affiliate') {
            const code = generateAffiliateCode(name);
            
            // 3a. Cria um cupom único para o afiliado
            const couponCode = `AFF${code}`; // Prefixo AFF + código do afiliado
            const commissionRate = 0.10; // Taxa padrão inicial (Admin pode mudar)
            
            const { data: couponData, error: couponError } = await supabase
                .from('coupons')
                .insert({
                    code: couponCode,
                    discount_type: 'percentage',
                    discount_value: commissionRate * 100, // Converte para porcentagem (10%)
                    min_purchase: 0,
                    max_uses: null, // Sem limite de usos
                    current_uses: 0,
                    expiry_date: null, // Sem data de expiração
                    is_active: true,
                })
                .select('id')
                .single();
                
            if (couponError || !couponData) {
                console.error("Erro ao criar cupom do afiliado:", couponError);
                toast.warning("Conta criada, mas houve um erro ao criar cupom de afiliado. Contacte o suporte.");
            } else {
                // 3b. Cria o registro de afiliado (sem coupon_id por enquanto, pois a coluna ainda não existe)
                const { error: affiliateError } = await supabase
                    .from('affiliates')
                    .insert({
                        user_id: authUid,
                        code: code,
                        // coupon_id: couponData.id, // Será adicionado quando a coluna for criada no banco
                        commission_rate: commissionRate, // Taxa padrão inicial
                        is_active: true,
                    });
                    
                if (affiliateError) {
                    // Se falhar ao criar o afiliado, deleta o cupom criado
                    await supabase.from('coupons').delete().eq('id', couponData.id);
                    console.error("Erro ao criar registro de afiliado:", affiliateError);
                    toast.warning("Conta criada, mas houve um erro ao registrar como afiliado. Contacte o suporte.");
                } else {
                    toast.success(`Registro de Afiliado concluído! Seu cupom é: ${couponCode}`);
                }
            }
        }
        
        // 4. Envio do E-mail de Boas-Vindas
        await sendEmailNotification({
            type: 'welcome_signup',
            data: {
                customerName: name,
                loginLink: window.location.origin + '/login',
            },
            recipientEmail: email,
        });
        
        refetchAllData(); 
        // Redireciona para a área de perfil (o ProfilePage fará o redirecionamento interno para /profile/affiliate se for o caso)
        onSuccess('user'); 
      } else {
        // Se for necessário confirmação por email, o usuário não estará logado imediatamente.
        onSuccess('user');
      }
      
    } catch (error) {
      // Error handled by auth.ts
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-2xl text-center">Crie sua Conta</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="role">Tipo de Conta</Label>
            <Select 
                value={selectedRole} 
                onValueChange={(value) => setSelectedRole(value as 'user' | 'affiliate')}
                disabled={isLoading}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione o Tipo de Conta" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="user" className="flex items-center">
                    <User className="h-4 w-4 mr-2" /> Cliente (Comprador)
                </SelectItem>
                <SelectItem value="affiliate" className="flex items-center">
                    <Zap className="h-4 w-4 mr-2 text-primary" /> Afiliado (Vendedor)
                </SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
                {selectedRole === 'affiliate' 
                    ? "Crie uma conta para promover nossos produtos e ganhar comissão."
                    : "Crie uma conta para comprar e gerenciar seus pedidos."
                }
            </p>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="name">Nome Completo</Label>
            <Input
              id="name"
              type="text"
              placeholder="Seu Nome"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              disabled={isLoading}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">E-mail</Label>
            <Input
              id="email"
              type="email"
              placeholder="seu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={isLoading}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Senha</Label>
            <Input
              id="password"
              type="password"
              placeholder="********"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={isLoading}
            />
          </div>
          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? "Criando Conta..." : "Criar Conta"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

export default SignupForm;