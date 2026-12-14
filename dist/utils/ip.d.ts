declare const 
/** Canonical address key */
ipCanonical: (ip?: string) => string, 
/** Valid address */
ipValid: (ip?: string) => ip is string, 
/** Chain of addresses */
ipArray: (ips: string) => string[], 
/** Numeric IPv4 value */
ipNumber: (ip: string) => number, 
/** Private address */
ipPrivate: (ip: string) => boolean, 
/** Address in range */
ipRangeMatch: ({ ip, range, }: {
    ip: string;
    range: string;
}) => boolean;
export { ipCanonical, ipValid, ipArray, ipNumber, ipPrivate, ipRangeMatch, };
