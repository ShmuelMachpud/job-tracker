import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';

import { UserMenu } from '../../auth/user-menu/user-menu';
import { GlobalSearch } from '../global-search/global-search';
import { QuickAdd } from '../quick-add/quick-add';

/**
 * המסגרת של האפליקציה: חלון לבן מעוגל עם סרגל עליון ואזור תוכן.
 * כל מסך מכניס לתוכה את התוכן שלו, ואת הפעולות שלו לסרגל העליון (עם התכונה shellActions).
 * הניווט, החיפוש הכללי, כפתור ה"+", הכניסה להשלמת נתונים והמשתמש המחובר שייכים לאפליקציה כולה,
 * ולכן הם חלק מהמסגרת.
 */
@Component({
  imports: [
    GlobalSearch,
    MatButtonModule,
    MatIconModule,
    QuickAdd,
    RouterLink,
    RouterLinkActive,
    UserMenu,
  ],
  selector: 'app-shell',
  styleUrl: './app-shell.scss',
  templateUrl: './app-shell.html',
})
export class AppShell {
  private readonly router = inject(Router);

  /** "ארגונים" מסומן בחברות ובחברות השמה, ברשימות ובעמודים של ארגון אחד. */
  protected onOrganizations(): boolean {
    const path = this.router.url.split(/[?#]/)[0];
    return path.startsWith('/companies') || path.startsWith('/agencies');
  }
}
