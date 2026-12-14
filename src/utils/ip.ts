const
    /** IPv4-mapped prefix */
    ipMappedPrefix = `::ffff:`,
    /** Max address length */
    ipMaxLength = 45,
    /** Max input length */
    ipInputMaxLength = 4e3,
    /** Max chain entries */
    ipArrayMax = 64,
    /** IPv4 bit count */
    ipv4Bits = 32,
    /** Reserved object keys */
    ipReservedKeys = [`__proto__`, `constructor`, `prototype`],
    /** IPv4 octet shape */
    ipv4OctetShape = /^\d{1,3}$/,
    /** Octet value, -1 invalid */
    ipOctetValue = (octet: string) => {
        if (!ipv4OctetShape.test(octet)) return -1;
        const value = Number(octet);
        return value > 255 ? -1 : value;
    },
    /** Mapped IPv4 octets */
    ipv4Mapped = (ip: string) => {
        if (!ip.startsWith(ipMappedPrefix)) return ``;
        const groups = ip.slice(ipMappedPrefix.length).split(`:`);
        if (groups.length != 2) return ``;
        const
            high = parseInt(groups[0], 16),
            low = parseInt(groups[1], 16);
        if (!Number.isInteger(high) || !Number.isInteger(low)) return ``;
        return [high >> 8, high & 0xFF, low >> 8, low & 0xFF].join(`.`);
    },
    /** Canonical address key */
    ipCanonical = (ip?: string) => {
        try {
            if (!ip || ip.length > ipMaxLength) return ``;
            if (ipReservedKeys.includes(ip)) return ``;
            if (ip.includes(`:`)) {
                const
                    hostname = new URL(`http://[${ip}]/`).hostname,
                    canonical = hostname.slice(1, -1).toLowerCase();
                return ipv4Mapped(canonical) || canonical;
            };
            const octets = ip.split(`.`);
            if (octets.length != 4) return ``;
            const values: number[] = [];
            for (let i = 0; i < octets.length; i++) {
                const octetValue = ipOctetValue(octets[i]);
                if (octetValue < 0) return ``;
                values.push(octetValue);
            };
            return values.join(`.`);
        } catch (e) {
            console.log(`ipCanonical failed`, e);
        };
        return ``;
    },
    /** Valid address */
    ipValid = (ip?: string): ip is string => ipCanonical(ip) != ``,
    /** Chain of addresses */
    ipArray = (ips: string) => {
        try {
            const ipList: string[] = [];
            if (!ips || ips.length > ipInputMaxLength) return ipList;
            const entries = ips.split(`,`);
            for (let i = 0; i < entries.length && ipList.length < ipArrayMax; i++) {
                const ip = ipCanonical(entries[i].trim());
                if (ip) ipList.push(ip);
            };
            return ipList;
        } catch (e) {
            console.log(`ipArray failed`, e);
        };
        return [];
    },
    /** Numeric IPv4 value */
    ipNumber = (ip: string): number => {
        try {
            const octets = ip.split(`.`);
            if (octets.length != 4) return NaN;
            let num = 0;
            for (let i = 0; i < octets.length; i++) {
                const octetValue = ipOctetValue(octets[i]);
                if (octetValue < 0) return NaN;
                num = num * 256 + octetValue;
            };
            return num;
        } catch (e) {
            console.log(`ipNumber failed`, e);
        };
        return NaN;
    },
    /** Private address */
    ipPrivate = (ip: string) =>
        !ip
        || ip == `::1`
        || /^(127\.|10\.|192\.168\.|169\.254\.)/.test(ip)
        || /^172\.(1[6-9]|2\d|3[01])\./.test(ip)
        || /^(fc|fd|fe80)/i.test(ip),
    /** Address in range */
    ipRangeMatch = ({
        ip,
        range,
    }: {
        ip: string,
        range: string,
    }): boolean => {
        try {
            const
                trimmed = `${range || ``}`.trim(),
                cut = trimmed.indexOf(`/`);
            if (cut == -1) return ip == trimmed;
            const
                bitsRaw = trimmed.slice(cut + 1),
                bits = Number(bitsRaw),
                ipNum = ipNumber(ip),
                baseNum = ipNumber(trimmed.slice(0, cut));
            if (
                !bitsRaw
                || !Number.isFinite(ipNum)
                || !Number.isFinite(baseNum)
                || !Number.isInteger(bits)
                || bits < 0
                || bits > ipv4Bits
            ) return false;
            const size = 2 ** (ipv4Bits - bits);
            return Math.floor(ipNum / size) == Math.floor(baseNum / size);
        } catch (e) {
            console.log(`ipRangeMatch failed`, e);
        };
        return false;
    };

export {
    ipCanonical,
    ipValid,
    ipArray,
    ipNumber,
    ipPrivate,
    ipRangeMatch,
}