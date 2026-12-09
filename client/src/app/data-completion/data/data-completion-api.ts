import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { JobApplication } from '../../applications/models/job-application';
import { Organization } from '../../catalogs/models/catalog';
import { Person } from '../../people/models/person';
import { JobFixRequest, MergeRequest, PersonFixRequest } from '../models/data-completion';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class DataCompletionApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/data-completion`;

  fixJob(id: string, request: JobFixRequest): Observable<JobApplication> {
    return this.http.patch<JobApplication>(`${this.baseUrl}/jobs/${id}`, request);
  }

  fixPerson(id: string, request: PersonFixRequest): Observable<Person> {
    return this.http.patch<Person>(`${this.baseUrl}/people/${id}`, request);
  }

  /** מחזיר את האדם שנשאר. */
  mergePeople(request: MergeRequest): Observable<Person> {
    return this.http.post<Person>(`${this.baseUrl}/people/merge`, request);
  }

  /** מחזיר את הארגון שנשאר. */
  mergeOrganizations(request: MergeRequest): Observable<Organization> {
    return this.http.post<Organization>(`${this.baseUrl}/organizations/merge`, request);
  }
}
