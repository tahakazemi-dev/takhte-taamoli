import { clockWidget } from './math/clock';
import { compassWidget } from './math/compass';
import { fingersWidget } from './math/fingers';
import { fractionWidget } from './math/fraction';
import { numberLineWidget } from './math/numberLine';
import { placeValueWidget } from './math/placeValue';
import { protractorWidget } from './math/protractor';
import { rulerWidget } from './math/ruler';
import { symmetryWidget } from './math/symmetry';
import { createTangramSetObjects, tangramWidget } from './math/tangram';
import { widgetRegistry } from './registry';

export function registerBuiltInWidgets(): void {
  widgetRegistry.register(numberLineWidget);
  widgetRegistry.register(clockWidget);
  widgetRegistry.register(fractionWidget);
  widgetRegistry.register(placeValueWidget);
  widgetRegistry.register(protractorWidget);
  widgetRegistry.register(rulerWidget);
  widgetRegistry.register(compassWidget);
  widgetRegistry.register(tangramWidget);
  widgetRegistry.register(fingersWidget);
  widgetRegistry.register(symmetryWidget);
}

export { createTangramSetObjects, widgetRegistry };
