import { Show } from 'solid-js';
import { isDragging, ghostPos, dragTitle } from './dragState';

export default function DragGhost() {
  return (
    <Show when={isDragging()}>
      <div
        aria-label="Drag preview"
        style={{
          position: 'fixed',
          left: `${ghostPos().x + 12}px`,
          top: `${ghostPos().y - 10}px`,
          'pointer-events': 'none',
          'z-index': '9999',
          'background': 'white',
          'border': '2px solid #3b82f6',
          'border-radius': '8px',
          'padding': '8px 12px',
          'box-shadow': '0 8px 24px rgba(0,0,0,0.2)',
          'max-width': '200px',
          'font-size': '14px',
          'font-weight': '500',
          'color': '#1f2937',
          'white-space': 'nowrap',
          'overflow': 'hidden',
          'text-overflow': 'ellipsis',
        }}
      >
        {dragTitle()}
      </div>
    </Show>
  );
}
