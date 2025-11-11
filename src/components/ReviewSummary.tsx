import React, { useMemo } from 'react';
import { Review } from '@/data/mockData';
import { Star } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

interface ReviewSummaryProps {
  reviews: Review[];
  averageRating: number;
}

const ReviewSummary: React.FC<ReviewSummaryProps> = ({ reviews, averageRating }) => {
  const totalReviews = reviews.length;

  const ratingCounts = useMemo(() => {
    const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    reviews.forEach(review => {
      if (review.rating >= 1 && review.rating <= 5) {
        counts[review.rating as keyof typeof counts]++;
      }
    });
    return counts;
  }, [reviews]);

  if (totalReviews === 0) {
    return null;
  }

  return (
    <div className="grid md:grid-cols-3 gap-6 p-4 border rounded-lg bg-muted/50">
      {/* Coluna 1: Média Geral */}
      <div className="flex flex-col items-center justify-center space-y-2 border-r md:border-r-0 md:border-b-0 md:col-span-1">
        <span className="text-6xl font-extrabold text-primary">{averageRating.toFixed(1)}</span>
        <div className="flex">
          {[...Array(5)].map((_, i) => (
            <Star
              key={i}
              className={cn("h-6 w-6", i < Math.round(averageRating) ? "fill-yellow-400 text-yellow-400" : "text-gray-300")}
            />
          ))}
        </div>
        <p className="text-sm text-muted-foreground">{totalReviews} avaliações</p>
      </div>

      {/* Coluna 2 & 3: Distribuição de Notas */}
      <div className="md:col-span-2 space-y-2">
        {[5, 4, 3, 2, 1].map((star) => {
          const count = ratingCounts[star as keyof typeof ratingCounts];
          const percentage = totalReviews > 0 ? (count / totalReviews) * 100 : 0;
          
          return (
            <div key={star} className="flex items-center space-x-3">
              <span className="w-4 text-sm font-medium">{star}</span>
              <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
              <Progress value={percentage} className="h-2 flex-grow" />
              <span className="w-8 text-right text-sm text-muted-foreground">{count}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ReviewSummary;