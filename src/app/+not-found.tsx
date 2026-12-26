import { Redirect } from 'expo-router';

/** An address Munib doesn't have (a mistyped or out-of-date link) goes Home, the way the parked screens do,
 *  instead of the router's own black "Unmatched Route" page. */
export default function NotFound() {
  return <Redirect href="/" />;
}
