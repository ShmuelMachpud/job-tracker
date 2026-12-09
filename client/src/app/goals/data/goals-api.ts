import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { Goal, GoalRequest } from '../models/goal';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class GoalsApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/goals`;

  getAll(): Observable<Goal[]> {
    return this.http.get<Goal[]>(this.baseUrl);
  }

  /** הרשימה שנשלחת מחליפה את כל היעדים, לפי הסדר. */
  replaceAll(requests: GoalRequest[]): Observable<Goal[]> {
    return this.http.put<Goal[]>(this.baseUrl, requests);
  }
}
