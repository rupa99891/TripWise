import type { Restaurant } from '../../types/api'
import { ImageWithFallback } from '../ui/ImageWithFallback'

interface RestaurantCardProps {
  restaurant: Restaurant
}

/** Restaurant card shown in the "Where to Eat" section. */
export function RestaurantCard({ restaurant }: RestaurantCardProps) {
  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <ImageWithFallback
        src={restaurant.image}
        alt={restaurant.name}
        className="h-40 w-full object-cover"
      />
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-base font-semibold text-slate-900">{restaurant.name}</h3>
          <span className="shrink-0 rounded-md bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">
            ★ {restaurant.rating.toFixed(1)}
          </span>
        </div>
        {restaurant.cuisine.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {restaurant.cuisine.map((item) => (
              <span key={item} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                {item}
              </span>
            ))}
          </div>
        ) : null}
        <p className="flex-1 text-sm text-slate-600">
          Average cost ₹{restaurant.averageCostPerPerson} per person
        </p>
        {restaurant.famousFor.length > 0 ? (
          <p className="line-clamp-2 text-sm text-slate-500">
            Famous for: {restaurant.famousFor.join(', ')}
          </p>
        ) : null}
      </div>
    </article>
  )
}