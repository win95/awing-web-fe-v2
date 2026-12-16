// Network/Explorer/Lead UI version switch, read on the server per request.
// NETWORK_VERSION=v2 enables the Website 2.0 implementation; anything else
// (including unset) keeps v1, so production is unchanged until flipped.
export type NetworkVersion = "v1" | "v2";

export function getNetworkVersion(): NetworkVersion {
  return process.env.NETWORK_VERSION === "v2" ? "v2" : "v1";
}
