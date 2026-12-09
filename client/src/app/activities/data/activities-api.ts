import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { Activity, ActivityChanges, ActivityRequest, ActivityResponse } from '../models/activity';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ActivitiesApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/activities`;

  getAll(): Observable<Activity[]> {
    return this.http.get<Activity[]>(this.baseUrl);
  }

  create(request: ActivityRequest): Observable<ActivityResponse> {
    return this.http.post<ActivityResponse>(this.baseUrl, request);
  }

  update(id: string, request: ActivityRequest): Observable<ActivityResponse> {
    return this.http.put<ActivityResponse>(`${this.baseUrl}/${id}`, request);
  }

  /** מחזיר את מה שהשתנה בגלל המחיקה ("קשר אחרון" של האדם מחושב מחדש). */
  delete(id: string): Observable<ActivityChanges> {
    return this.http.delete<ActivityChanges>(`${this.baseUrl}/${id}`);
  }
}
