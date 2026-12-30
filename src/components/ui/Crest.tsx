/**
 * Assinatura da marca: o recorte em degraus das platibandas, as fachadas antigas do interior nordestino.
 * Aparece só na passagem entre o marrom e a areia, sem virar ilustração.
 */
export function Crest({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 640 56" aria-hidden focusable="false" className={`block h-auto w-[min(86vw,640px)] ${className}`}>
      <path fill="currentColor" d="M0 56.5V56c10 0 16-5 16-14v-2c0-8 6-14 14-14h110c8 0 14-5 14-13v0c0-7 6-13 14-13h304c8 0 14 6 14 13v0c0 8 6 13 14 13h110c8 0 14 6 14 14v2c0 9 6 14 16 14v.5z" />
    </svg>
  );
}
