// Only this project's Cloudflare addresses are refused; www and the live domain are served as before.
import { isPrivateAddress, privateAddress } from "./_shared/private-address.js";
export const onRequest = (context) => (isPrivateAddress(context.request.url) ? privateAddress() : context.next());
