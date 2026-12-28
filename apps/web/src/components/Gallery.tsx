// Photo gallery used on several pages. Shows nothing until photos are added
// in the Admin Studio.

export function PhotoGallery({ photos }: { photos?: string[] }) {
  const items = (photos ?? []).filter(Boolean)
  if (items.length === 0) return null
  return (
    <section className="bg-white py-16">
      <div className="container-x grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((src, i) => (
          <img
            key={`${src}-${i}`}
            src={src}
            alt="WALSA Female Forum photograph"
            loading="lazy"
            className="h-64 w-full rounded-lg object-cover"
          />
        ))}
      </div>
    </section>
  )
}
