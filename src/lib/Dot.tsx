export default function Dot({ veg }: { veg: boolean }) {
  const c = veg ? '#2e8b3d' : '#b3261e'
  return <span title={veg ? 'Vegetarian' : 'Non-vegetarian'} className="inline-flex w-4 h-4 items-center justify-center rounded-[3px] border-[1.5px] shrink-0" style={{ borderColor: c }}><span className="w-2 h-2 rounded-full" style={{ background: c }} /></span>
}
// end
