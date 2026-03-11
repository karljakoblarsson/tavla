import { createEffect } from 'solid-js';
import { useNavigate } from '@tanstack/solid-router';
import { getOrCreateDefaultBoardId } from '../store/boardStorage';

export default function HomePage() {
  const navigate = useNavigate();

  createEffect(() => {
    const boardId = getOrCreateDefaultBoardId();
    navigate({ to: '/$boardId', params: { boardId } });
  });

  return null;
}
