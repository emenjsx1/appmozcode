import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Link } from 'react-router-dom';

interface AddReviewFormProps {
  productId: string;
}

const AddReviewForm: React.FC<AddReviewFormProps> = ({ productId }) => {
  const { currentUser } = useMarketplace();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      toast.error("Você precisa estar logado para enviar um review.");
      return;
    }
    if (rating === 0 || comment.trim() === '') {
      toast.error("Por favor, forneça uma avaliação e um comentário.");
      return;
    }

    setIsSubmitting(true);

    // Simulação de envio de review
    setTimeout(() => {
      toast.success("Review enviado com sucesso! Ele será publicado após a aprovação do administrador.");
      setRating(0);
      setComment('');
      setIsSubmitting(false);
    }, 1500);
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