import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Star, Camera, Image as ImageIcon, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';
import { takePicture, NativeFeatureException, NativeFeatureError } from '@/services/nativeFeatures';
import { isRunningInApp } from '@/utils/platform';

interface AddReviewFormProps {
  productId: string;
}

const AddReviewForm: React.FC<AddReviewFormProps> = ({ productId }) => {
  const { currentUser } = useMarketplace();
  const queryClient = useQueryClient();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const isNativeApp = isRunningInApp();

  const handleTakePhoto = async () => {
    try {
      const photoUrl = await takePicture({
        quality: 80,
        allowEditing: true,
        resultType: 'uri',
        source: 'camera',
      });
      setImageUrl(photoUrl);
      toast.success('Foto capturada com sucesso!');
    } catch (error) {
      if (error instanceof NativeFeatureException) {
        if (error.code === NativeFeatureError.PERMISSION_DENIED) {
          toast.error('Permissão de câmera negada. Por favor, habilite nas configurações.');
        } else if (error.code === NativeFeatureError.USER_CANCELLED) {
          // User cancelled, no need to show error
        } else {
          toast.error('Erro ao capturar foto: ' + error.message);
        }
      } else {
        toast.error('Erro ao capturar foto');
      }
    }
  };

  const handleSelectPhoto = async () => {
    try {
      const photoUrl = await takePicture({
        quality: 80,
        allowEditing: true,
        resultType: 'uri',
        source: 'photos',
      });
      setImageUrl(photoUrl);
      toast.success('Foto selecionada com sucesso!');
    } catch (error) {
      if (error instanceof NativeFeatureException) {
        if (error.code === NativeFeatureError.PERMISSION_DENIED) {
          toast.error('Permissão de galeria negada. Por favor, habilite nas configurações.');
        } else if (error.code === NativeFeatureError.USER_CANCELLED) {
          // User cancelled, no need to show error
        } else {
          toast.error('Erro ao selecionar foto: ' + error.message);
        }
      } else {
        toast.error('Erro ao selecionar foto');
      }
    }
  };

  const handleRemoveImage = () => {
    setImageUrl(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !currentUser.auth_uid) {
      toast.error("Você precisa estar logado para enviar um review.");
      return;
    }
    if (rating === 0 || comment.trim() === '') {
      toast.error("Por favor, forneça uma avaliação e um comentário.");
      return;
    }

    setIsSubmitting(true);

    try {
      const { error } = await supabase
        .from('reviews')
        .insert({
          product_id: productId,
          user_id: currentUser.auth_uid as string, // Garantindo que o tipo seja string (UUID)
          rating: rating,
          comment: comment.trim(),
          status: 'Pending', // Novo status padrão
        });

      if (error) throw new Error(error.message);

      toast.success("Review enviado com sucesso! Ele será publicado após a aprovação do administrador.");
      setRating(0);
      setComment('');
      
      // Invalida a query de reviews para que o admin veja o novo review pendente
      queryClient.invalidateQueries({ queryKey: ['reviews'] });

    } catch (error) {
      console.error("Review submission error:", error);
      toast.error("Erro ao enviar review: " + (error as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle className="text-xl">Deixe sua Avaliação</CardTitle>
      </CardHeader>
      <CardContent>
        {!currentUser ? (
          <p className="text-muted-foreground">
            <Link to="/login" className="text-primary hover:underline">Faça login</Link> para deixar sua avaliação.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Sua Nota:</Label>
              <div className="flex space-x-1">
                {[1, 2, 3, 4, 5].map((starValue) => (
                  <Star
                    key={starValue}
                    className={cn(
                      "h-6 w-6 cursor-pointer transition-colors",
                      starValue <= rating ? "fill-yellow-400 text-yellow-400" : "text-gray-300"
                    )}
                    onClick={() => setRating(starValue)}
                  />
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="comment">Seu Comentário:</Label>
              <Textarea
                id="comment"
                placeholder="O que você achou do produto?"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                required
                rows={4}
              />
            </div>
            
            {isNativeApp && (
              <div className="space-y-2">
                <Label>Adicionar Foto (Opcional):</Label>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleTakePhoto}
                    className="flex-1"
                  >
                    <Camera className="h-4 w-4 mr-2" />
                    Tirar Foto
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleSelectPhoto}
                    className="flex-1"
                  >
                    <ImageIcon className="h-4 w-4 mr-2" />
                    Galeria
                  </Button>
                </div>
                {imageUrl && (
                  <div className="relative mt-2">
                    <img
                      src={imageUrl}
                      alt="Review preview"
                      className="w-full h-48 object-cover rounded-md"
                    />
                    <Button
                      type="button"
                      variant="destructive"
                      size="icon"
                      className="absolute top-2 right-2"
                      onClick={handleRemoveImage}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </div>
            )}
            
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Enviando..." : "Enviar Review"}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
};

export default AddReviewForm;