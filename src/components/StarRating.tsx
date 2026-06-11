import { useEffect, useState } from 'react';
import { Star } from 'lucide-react';

interface StarRatingProps {
  stars: number;
  size?: 'sm' | 'md' | 'lg';
}

const sizeMap = {
  sm: 'w-4 h-4',
  md: 'w-6 h-6',
  lg: 'w-8 h-8',
};

export default function StarRating({ stars, size = 'md' }: StarRatingProps) {
  const [visibleStars, setVisibleStars] = useState(0);

  useEffect(() => {
    setVisibleStars(0);
    const timers: ReturnType<typeof setTimeout>[] = [];
    for (let i = 1; i <= Math.min(stars, 3); i++) {
      timers.push(setTimeout(() => setVisibleStars(i), i * 300));
    }
    return () => timers.forEach(clearTimeout);
  }, [stars]);

  return (
    <div className="flex gap-1">
      {[1, 2, 3].map((i) => (
        <Star
          key={i}
          className={`${sizeMap[size]} transition-all duration-300 ${
            i <= visibleStars
              ? 'fill-yellow-400 text-yellow-400 scale-110'
              : 'fill-gray-600 text-gray-600'
          }`}
        />
      ))}
    </div>
  );
}
