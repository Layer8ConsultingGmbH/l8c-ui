import { Pipe, PipeTransform } from '@angular/core';
import { formatDate } from '@l8c/ui/internal/picker';

/** Formats an ISO date or a Date as "07 Mar 2026" in the given language */
@Pipe({ name: 'l8cFormatDate' })
export class L8cFormatDatePipe implements PipeTransform {
  transform(value: string | Date | null | undefined, lang?: string | null): string {
    return formatDate(value, lang);
  }
}
