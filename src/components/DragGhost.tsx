import { Show } from 'solid-js';
import { isDragging, ghostPos, dragTitle } from './dragState';

export default function DragGhost() {
  return (
    <Show when={isDragging()}>
      <div
        aria-label="Drag preview"
        style={{ left: `${ghostPos().x + 12}px`, top: `${ghostPos().y - 10}px` }}
        class="fixed pointer-events-none z-[9999] bg-white border-l-4 border-l-brand rounded-sm px-3 py-2 shadow-xl max-w-[200px] text-sm font-condensed font-bold text-black whitespace-nowrap overflow-hidden text-ellipsis"
      >
        {dragTitle()}
      </div>
    </Show>
  );
}
