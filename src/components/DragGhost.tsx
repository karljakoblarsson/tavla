import { Show } from 'solid-js';
import { isDragging, ghostPos, dragTitle } from './dragState';

export default function DragGhost() {
  return (
    <Show when={isDragging()}>
      <div
        aria-label="Drag preview"
        style={{ left: `${ghostPos().x + 12}px`, top: `${ghostPos().y - 10}px` }}
        class="fixed pointer-events-none z-[9999] bg-white border-2 border-blue-500 rounded-lg px-3 py-2 shadow-lg max-w-[200px] text-sm font-medium text-gray-800 whitespace-nowrap overflow-hidden text-ellipsis"
      >
        {dragTitle()}
      </div>
    </Show>
  );
}
