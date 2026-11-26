export default function SectionCard({ children, className = '', ...props }) {
  return (
    <div 
      className={`bg-zinc-950 p-4 sm:p-5 rounded-xl border border-zinc-800/80 space-y-4 ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
