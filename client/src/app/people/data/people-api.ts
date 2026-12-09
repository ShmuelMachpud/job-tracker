import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { NextActionUpdate } from '../../activities/models/activity';
import { Person, PersonRequest } from '../models/person';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class PeopleApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/people`;

  getAll(): Observable<Person[]> {
    return this.http.get<Person[]>(this.baseUrl);
  }

  create(request: PersonRequest): Observable<Person> {
    return this.http.post<Person>(this.baseUrl, request);
  }

  update(id: string, request: PersonRequest): Observable<Person> {
    return this.http.put<Person>(`${this.baseUrl}/${id}`, request);
  }

  /** מחליף רק את הפעולה הבאה ואת התאריך שלה. */
  setNextAction(id: string, update: NextActionUpdate): Observable<Person> {
    return this.http.patch<Person>(`${this.baseUrl}/${id}/next-action`, update);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
