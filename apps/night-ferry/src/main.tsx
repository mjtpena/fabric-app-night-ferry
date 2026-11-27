import { Anchor, BookOpen, ClipboardCheck, FileText, Info, Ship, ShieldAlert } from 'lucide-react';
import { mountApp } from '@x10/shared/runtime';

import { App } from './App';
import { config } from './app.config';
import './index.css';

const icons = [
  <Ship size={18} key="ferry" />,
  <FileText size={18} key="manifest" />,
  <ClipboardCheck size={18} key="landing" />,
  <Anchor size={18} key="log" />,
  <ShieldAlert size={18} key="harbour" />,
  <BookOpen size={18} key="book" />,
  <Info size={18} key="about" />,
];
const nav = config.nav.map((item, idx) => ({ ...item, icon: icons[idx] }));

mountApp({ ...config, nav }, <App />);
