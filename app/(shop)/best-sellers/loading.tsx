export default function Loading() {
  return <div className="wrap py-14" role="status"><span className="sr-only">Loading</span><div className="mb-10 h-12 w-64 bg-mist" /><div className="grid grid-cols-2 gap-6 lg:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <div key={i} className="aspect-3/4 animate-pulse bg-mist" />)}</div></div>;
}
