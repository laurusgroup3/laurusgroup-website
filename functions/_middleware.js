// Runs before every page. This site publishes its whole folder, so internal files are refused here, however the address is
// written: the redirect list alone could be sidestepped by encoding it (found 1 January 2027).
// Only this project's Cloudflare addresses are refused as private; www and the live domain are served as before.
import { isInternalPath, notFound } from "./_shared/internal-files.js";
import { isPrivateAddress, privateAddress } from "./_shared/private-address.js";
export const onRequest = (context) => {
  if (isPrivateAddress(context.request.url)) return privateAddress();
  return isInternalPath(new URL(context.request.url).pathname) ? notFound() : context.next();
};
