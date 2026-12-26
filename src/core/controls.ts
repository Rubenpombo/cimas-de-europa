import type { ClimbEngine } from './engine';
import { WORLD_WIDTH, clamp } from './physics';

export interface InputControllerOptions {
  /** Callback opcional para gestionar el reinicio desde la UI (por defecto llama a retryFromStart) */
  onRetry?: () => void;
  /** Factor opcional para escalar el arrastre en píxeles CSS */
  getDragScale?: () => number;
  /** Devuelve true cuando la pantalla de título o un menú abierto bloquean el control de juego */
  isBlocked?: () => boolean;
}

/**
 * Controlador táctil de un solo dedo para móvil con soporte de ratón y teclado en escritorio.
 * - Colgado/apuntando: arrastrar hacia abajo-opuesto apunta el tirachinas y soltar lanza
 *   (volver a la zona muerta cancela limpiamente sin saltar).
 * - En el aire/cayendo: cualquier toque dispara tryGrab() inmediato con buffer de entrada.
 * - Teclado: Espacio (agarrar / reintentar tras caída o cumbre), R (reinicio rápido), Esc (cancelar).
 */
export class InputController {
  private canvas: HTMLCanvasElement;
  private engine: ClimbEngine;
  private options: InputControllerOptions;
  private activePointerId: number | null = null;
  private destroyed = false;

  private readonly handlePointerDown: (e: PointerEvent) => void;
  private readonly handlePointerMove: (e: PointerEvent) => void;
  private readonly handlePointerUp: (e: PointerEvent) => void;
  private readonly handlePointerCancel: (e: PointerEvent) => void;
  private readonly handleTouchMove: (e: TouchEvent) => void;
  private readonly handleKeyDown: (e: KeyboardEvent) => void;

  constructor(
    canvas: HTMLCanvasElement,
    engine: ClimbEngine,
    options: InputControllerOptions = {}
  ) {
    this.canvas = canvas;
    this.engine = engine;
    this.options = options;

    if (this.canvas.style) {
      this.canvas.style.touchAction = 'none';
    }

    this.handlePointerDown = (e: PointerEvent) => this.onPointerDown(e);
    this.handlePointerMove = (e: PointerEvent) => this.onPointerMove(e);
    this.handlePointerUp = (e: PointerEvent) => this.onPointerUp(e);
    this.handlePointerCancel = (e: PointerEvent) => this.onPointerCancel(e);
    this.handleTouchMove = (e: TouchEvent) => {
      e.preventDefault();
    };
    this.handleKeyDown = (e: KeyboardEvent) => this.onKeyDown(e);

    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerup', this.handlePointerUp);
    this.canvas.addEventListener('pointercancel', this.handlePointerCancel);
    this.canvas.addEventListener('touchmove', this.handleTouchMove, { passive: false });
    window.addEventListener('keydown', this.handleKeyDown);
  }

  public setEngine(engine: ClimbEngine): void {
    this.activePointerId = null;
    this.engine = engine;
  }

  public reset(): void {
    if (this.activePointerId !== null) {
      this.releaseCapture(this.activePointerId);
      this.activePointerId = null;
    }
    if (this.engine.aim.active || this.engine.climber.state === 'aiming') {
      this.engine.cancelAim();
    }
  }

  private getCanvasCssCoords(e: PointerEvent): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  private computeDragScale(): number {
    if (this.options.getDragScale) {
      return this.options.getDragScale();
    }
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || rect.width <= 0) return 1;
    // Escala consistente respecto al ancho lógico (420) para que la sensación del pulgar
    // sea equivalente entre móviles estrechos (360px) y ventanas amplias de escritorio.
    return clamp(WORLD_WIDTH / rect.width, 0.65, 1.35);
  }

  private onPointerDown(e: PointerEvent): void {
    if (this.destroyed) return;
    // Ignorar botón secundario del ratón
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (this.options.isBlocked?.()) return;

    e.preventDefault();
    if (this.engine.paused) return;

    const state = this.engine.climber.state;

    // En el aire o cayendo: toque instantáneo de agarre con buffer
    if (state === 'airborne' || state === 'falling') {
      this.engine.tryGrab();
      return;
    }

    // Colgado o apuntando: iniciar tirachinas con un solo dedo
    if (state === 'hanging' || state === 'aiming') {
      // Si ya hay un dedo principal apuntando y llega un segundo toque accidental,
      // cancelar si el tirachinas estaba dentro de la zona muerta o ignorar el segundo dedo.
      if (this.activePointerId !== null && this.activePointerId !== e.pointerId) {
        if (!this.engine.aim.valid) {
          this.engine.cancelAim();
          this.activePointerId = null;
        }
        return;
      }

      const { x, y } = this.getCanvasCssCoords(e);
      this.activePointerId = e.pointerId;
      try {
        this.canvas.setPointerCapture?.(e.pointerId);
      } catch {
        // Eventos sintéticos o navegadores sin captura activa
      }
      this.engine.beginAim(x, y, e.pointerId);
    }
  }

  private onPointerMove(e: PointerEvent): void {
    if (this.destroyed) return;
    if (this.activePointerId === null || e.pointerId !== this.activePointerId) return;

    e.preventDefault();
    if (this.engine.paused) {
      this.finishAimCancel(e.pointerId);
      return;
    }

    if (this.engine.climber.state !== 'aiming') {
      this.activePointerId = null;
      return;
    }

    const { x, y } = this.getCanvasCssCoords(e);
    this.engine.updateAim(x, y, this.computeDragScale());
  }

  private onPointerUp(e: PointerEvent): void {
    if (this.destroyed) return;
    if (this.activePointerId === null || e.pointerId !== this.activePointerId) return;

    e.preventDefault();
    const { x, y } = this.getCanvasCssCoords(e);

    if (this.engine.climber.state === 'aiming' && !this.engine.paused) {
      this.engine.updateAim(x, y, this.computeDragScale());
      // Si el dedo regresó a la zona muerta (valid === false), releaseAim cancela limpiamente
      this.engine.releaseAim();
    } else {
      this.engine.cancelAim();
    }

    this.releaseCapture(e.pointerId);
    this.activePointerId = null;
  }

  private onPointerCancel(e: PointerEvent): void {
    if (this.destroyed) return;
    if (this.activePointerId === null || e.pointerId !== this.activePointerId) return;

    e.preventDefault();
    this.finishAimCancel(e.pointerId);
  }

  private finishAimCancel(pointerId: number): void {
    this.engine.cancelAim();
    this.releaseCapture(pointerId);
    this.activePointerId = null;
  }

  private releaseCapture(pointerId: number): void {
    try {
      if (this.canvas.hasPointerCapture?.(pointerId)) {
        this.canvas.releasePointerCapture(pointerId);
      }
    } catch {
      // Sin captura activa
    }
  }

  private onKeyDown(e: KeyboardEvent): void {
    if (this.destroyed) return;
    if (this.options.isBlocked?.()) return;

    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable)
    ) {
      return;
    }

    if (e.code === 'Escape') {
      if (this.engine.climber.state === 'aiming') {
        e.preventDefault();
        this.engine.cancelAim();
        this.activePointerId = null;
      }
      return;
    }

    if (e.code === 'Space' || e.key === ' ') {
      if (this.engine.paused) return;
      const state = this.engine.climber.state;
      if (state === 'airborne' || state === 'falling') {
        e.preventDefault();
        this.engine.tryGrab();
      } else if (state === 'rope_catch' || state === 'summit') {
        e.preventDefault();
        this.triggerRetry();
      }
      return;
    }

    if (
      (e.code === 'KeyR' || e.key === 'r' || e.key === 'R') &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey
    ) {
      e.preventDefault();
      this.triggerRetry();
    }
  }

  private triggerRetry(): void {
    this.activePointerId = null;
    if (this.options.onRetry) {
      this.options.onRetry();
    } else {
      this.engine.retryFromStart();
    }
  }

  /**
   * Desmonta todos los listeners del canvas y de window limpiamente.
   */
  public destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.activePointerId = null;

    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerup', this.handlePointerUp);
    this.canvas.removeEventListener('pointercancel', this.handlePointerCancel);
    this.canvas.removeEventListener('touchmove', this.handleTouchMove);
    window.removeEventListener('keydown', this.handleKeyDown);
  }
}
