import { AppMarker } from './AppMarker.js';
import { Item } from './Item.js';
import { Person } from './Person.js';
import { Receipt } from './Receipt.js';
import { Sign } from './Sign.js';
import { Watch } from './Watch.js';

export type AppSchema = {
  Person: Person;
  AppMarker: AppMarker;
  Watch: Watch;
  Item: Item;
  Receipt: Receipt;
  Sign: Sign;
};

export const schema = [Person, AppMarker, Watch, Item, Receipt, Sign];
