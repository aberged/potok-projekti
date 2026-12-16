// Potok's error codes as the app's own words. The app shows one line, so every
// code that means the same to a person lands on the same line.

import type { Key, Values } from '../i18n';
import { translator } from '../i18n';

export function describeError(error: string): Key {
  switch (error) {
    case 'rate_limited':
      return 'errorRate';
    case 'forbidden':
    case 'not_permitted':
      return 'errorForbidden';
    case 'not_a_member':
      return 'notMember';
    case 'no_config':
      return 'errorNoConfig';
    case 'closed':
      return 'errorClosed';
    case 'conflict':
      return 'conflict';
    case 'too_large':
    case 'too_big':
      return 'errorTooLarge';
    case 'disconnected':
      return 'errorOffline';
    case 'invalid_value':
    case 'invalid_collection':
    case 'invalid_rules':
    case 'invalid_description':
    case 'invalid_group':
    case 'invalid_key':
    case 'invalid_event':
    case 'invalid_match':
    case 'invalid_aggregate':
      return 'errorInvalid';
    default:
      return 'errorGeneric';
  }
}

/** A word in the page's language, for the lines the app says itself. */
export function word(key: Key, values?: Values): string {
  return translator(document.documentElement.lang || 'sr')(key, values);
}

export function said(error: string): string {
  return word(describeError(error));
}
