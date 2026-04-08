import { Card } from "@/components/ui/card";

export function GallerySkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: 6 }).map((_, i) => (
        <Card key={i} className="overflow-hidden border-border/50">
          <div className="aspect-square bg-secondary/50 animate-pulse" />
          <div className="p-4 space-y-3">
            <div className="h-4 bg-secondary/50 rounded animate-pulse" />
            <div className="h-3 bg-secondary/50 rounded w-2/3 animate-pulse" />
          </div>
        </Card>
      ))}
    </div>
  );
}

export function GenerationDetailSkeleton() {
  return (
    <div className="max-w-4xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Image */}
        <div className="lg:col-span-2">
          <Card className="overflow-hidden border-border/50">
            <div className="aspect-square bg-secondary/50 animate-pulse" />
          </Card>
        </div>

        {/* Details */}
        <div className="space-y-6">
          <Card className="p-6 border-border/50 space-y-4">
            <div className="space-y-3">
              <div className="h-3 bg-secondary/50 rounded w-1/3 animate-pulse" />
              <div className="h-4 bg-secondary/50 rounded animate-pulse" />
              <div className="h-4 bg-secondary/50 rounded animate-pulse" />
            </div>

            <div className="pt-4 border-t border-border">
              <div className="h-3 bg-secondary/50 rounded w-1/4 animate-pulse mb-2" />
              <div className="h-4 bg-secondary/50 rounded w-1/2 animate-pulse" />
            </div>

            <div className="pt-4 border-t border-border">
              <div className="h-3 bg-secondary/50 rounded w-1/4 animate-pulse mb-2" />
              <div className="h-4 bg-secondary/50 rounded w-3/4 animate-pulse" />
            </div>
          </Card>

          {/* Actions */}
          <div className="space-y-3">
            <div className="h-10 bg-secondary/50 rounded animate-pulse" />
            <div className="h-10 bg-secondary/50 rounded animate-pulse" />
          </div>
        </div>
      </div>
    </div>
  );
}
