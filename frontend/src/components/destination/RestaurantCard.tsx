import type { Restaurant } from '../../types/api'
import { formatINR } from '../../utils/format'
import { ImageWithFallback } from '../ui/ImageWithFallback'

interface RestaurantCardProps {
  restaurant: Restaurant
}

/** Restaurant card shown in the "Where to Eat" section. */
export function RestaurantCard({ restaurant }: RestaurantCardProps) {
  return (
    <article className="card card-interactive gap-3 overflow-hidden">
      <div className="relative h-44 overflow-hidden">
        <ImageWithFallback
          src={restaurant.image}
          alt={restaurant.name}
          className="h-full w-full object-cover"
        />
        <span className="badge badge-emerald absolute right-2.5 top-2.5 bg-white/90 backdrop-blur">
          ★ {restaurant.rating.toFixed(1)}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-2.5 px-5 pb-5">
        <h3 className="font-display text-lg font-bold text-slate-900">{restaurant.name}</h3>
        <p className="line-clamp-2 text-sm leading-relaxed text-slate-600">
          {restaurant.description}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {[...restaurant.famousFor, ...restaurant.cuisine].map((tag) => (
            <span key={tag} className="chip">
              {tag}
            </span>
          ))}
        </div>
        <div className="mt-auto flex items-center justify-between pt-1">
          <p className="text-sm font-semibold text-slate-700">
            {formatINR(restaurant.averageCostPerPerson)}
            <span className="ml-1 text-xs font-normal text-slate-500">/ person</span>
          </p>
          <p className="text-xs text-slate-500">{restaurant.rating.toFixed(1)} rating</p>
        </div>
      </div>
    </article>
  )
}