import { Application, Graphics, Text } from 'pixi.js';

// Placeholder map layer. M1 replaces this with provinces.png lookup + zoom/pan.
export async function createMapView(container: HTMLElement): Promise<Application> {
  const app = new Application();
  await app.init({ resizeTo: container, background: '#1b2430', antialias: true });
  container.appendChild(app.canvas);

  const frame = new Graphics();
  const label = new Text({
    text: 'Xəritə (M1)',
    style: { fill: '#c9b98a', fontSize: 28, fontFamily: 'Georgia, serif' },
  });
  label.anchor.set(0.5);
  app.stage.addChild(frame, label);

  const layout = (): void => {
    const { width, height } = app.screen;
    frame.clear().rect(20, 20, width - 40, height - 40).stroke({ color: 0x5a6a7a, width: 2 });
    label.position.set(width / 2, height / 2);
  };
  layout();
  app.renderer.on('resize', layout);

  return app;
}
