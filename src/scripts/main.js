// Starts everything. The page is readable before any of this runs.
import './header.js';
import './projects.js';
import './skills.js';
import './steps.js';
import './question.js';
import './scanner.js';
import { startPages } from './pages.js';
import { startDots } from './dots/scene.js';

startPages();
startDots();
