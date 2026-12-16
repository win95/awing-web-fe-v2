// Network/Explorer/Lead UI version switch, read on the server per request.
// NETWORK_VERSION defaults to v2 (Website 2.0); only explicit v1 switches back.
export type NetworkVersion = "v1" | "v2";

export function getNetworkVersion(): NetworkVersion {
  return process.env.NETWORK_VERSION === "v1" ? "v1" : "v2";
}
