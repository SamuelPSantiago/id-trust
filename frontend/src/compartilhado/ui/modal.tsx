import { useEffect, useRef, type ReactNode } from 'react';
import { IconeFechar } from '@/compartilhado/icones/icones';
import { Button } from '@/compartilhado/ui/button';

interface Props {
  rotulo: string;
  onFechar: () => void;
  children: ReactNode;
}

// <dialog> nativo: showModal() já dá o fundo na tela toda, prende o foco e fecha no Esc.
export function Modal({ rotulo, onFechar, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialogo = ref.current;
    if (dialogo && !dialogo.open) dialogo.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={rotulo}
      onClose={onFechar}
      className="m-auto w-[calc(100%-2rem)] max-w-lg overflow-visible bg-transparent p-0 backdrop:bg-black/40 backdrop:backdrop-blur-sm"
    >
      <div className="relative">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Fechar"
          onClick={() => ref.current?.close()}
          className="absolute top-4 right-4 z-10 rounded-full"
        >
          <IconeFechar className="icone-mono size-6" />
        </Button>
        {children}
      </div>
    </dialog>
  );
}
