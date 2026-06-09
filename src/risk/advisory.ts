import type { VulnerabilityInfo } from '../types'

interface AdvisoryDBEntry {
  id: string
  title: string
  severity: 'low' | 'medium' | 'high' | 'critical'
  description: string
  packageName: string
  affectedVersions: string
  fixedVersions?: string
  url?: string
}

const STUB_ADVISORIES: AdvisoryDBEntry[] = [
  {
    id: 'CVE-2021-44906',
    title: 'Minimist Prototype Pollution',
    severity: 'high',
    description: 'Minimist <=1.2.5 is vulnerable to Prototype Pollution via file index.js',
    packageName: 'minimist',
    affectedVersions: '<=1.2.5',
    fixedVersions: '>=1.2.6',
    url: 'https://nvd.nist.gov/vuln/detail/CVE-2021-44906'
  },
  {
    id: 'CVE-2022-37601',
    title: 'Prototype Pollution in loader-utils',
    severity: 'critical',
    description: 'Prototype pollution vulnerability in function parseQuery in parseQuery.js',
    packageName: 'loader-utils',
    affectedVersions: '<1.4.1 || >=2.0.0 <2.0.3',
    fixedVersions: '>=1.4.1 >=2.0.3',
    url: 'https://nvd.nist.gov/vuln/detail/CVE-2022-37601'
  },
  {
    id: 'CVE-2022-25883',
    title: 'Regular Expression Denial of Service in semver',
    severity: 'high',
    description: 'Versions of semver before 7.5.2 are vulnerable to Regular Expression Denial of Service',
    packageName: 'semver',
    affectedVersions: '<7.5.2',
    fixedVersions: '>=7.5.2',
    url: 'https://nvd.nist.gov/vuln/detail/CVE-2022-25883'
  },
  {
    id: 'CVE-2021-23337',
    title: 'Command Injection in lodash',
    severity: 'high',
    description: 'Lodash versions prior to 4.17.21 are vulnerable to Command Injection',
    packageName: 'lodash',
    affectedVersions: '<4.17.21',
    fixedVersions: '>=4.17.21',
    url: 'https://nvd.nist.gov/vuln/detail/CVE-2021-23337'
  },
  {
    id: 'CVE-2021-3765',
    title: 'Prototype Pollution in js-yaml',
    severity: 'high',
    description: 'js-yaml prior to 4.1.0 is vulnerable to Code Injection',
    packageName: 'js-yaml',
    affectedVersions: '<4.1.0',
    fixedVersions: '>=4.1.0',
    url: 'https://nvd.nist.gov/vuln/detail/CVE-2021-3765'
  },
  {
    id: 'CVE-2023-0842',
    title: 'Prototype Pollution in xml2js',
    severity: 'high',
    description: 'xml2js versions before 0.5.0 allow external entities to be parsed',
    packageName: 'xml2js',
    affectedVersions: '<0.5.0',
    fixedVersions: '>=0.5.0',
    url: 'https://nvd.nist.gov/vuln/detail/CVE-2023-0842'
  },
  {
    id: 'CVE-2020-15228',
    title: 'Improper Neutralization in @actions/core',
    severity: 'medium',
    description: 'GitHub Actions Core vulnerable to Arbitrary Code Injection',
    packageName: '@actions/core',
    affectedVersions: '<1.2.6',
    fixedVersions: '>=1.2.6',
    url: 'https://nvd.nist.gov/vuln/detail/CVE-2020-15228'
  },
  {
    id: 'CVE-2022-21681',
    title: 'ReDoS in marked',
    severity: 'medium',
    description: 'Marked versions <4.0.10 are vulnerable to Regular Expression Denial of Service',
    packageName: 'marked',
    affectedVersions: '<4.0.10',
    fixedVersions: '>=4.0.10',
    url: 'https://nvd.nist.gov/vuln/detail/CVE-2022-21681'
  },
  {
    id: 'GHSA-wf7x-fh78-6v3c',
    title: 'Prototype Pollution in flat',
    severity: 'critical',
    description: 'flat package vulnerable to Prototype Pollution',
    packageName: 'flat',
    affectedVersions: '<5.0.1',
    fixedVersions: '>=5.0.1'
  },
  {
    id: 'CVE-2021-3807',
    title: 'Regular Expression Denial of Service in ansi-regex',
    severity: 'medium',
    description: 'ansi-regex is vulnerable to Inefficient Regular Expression Complexity',
    packageName: 'ansi-regex',
    affectedVersions: '<5.0.1',
    fixedVersions: '>=5.0.1',
    url: 'https://nvd.nist.gov/vuln/detail/CVE-2021-3807'
  },
  {
    id: 'CVE-2022-24434',
    title: 'Prototype Pollution in dicer',
    severity: 'high',
    description: 'dicer vulnerable to Crash due to invalid incoming messages',
    packageName: 'dicer',
    affectedVersions: '<0.3.1',
    fixedVersions: '>=0.3.1',
    url: 'https://nvd.nist.gov/vuln/detail/CVE-2022-24434'
  },
  {
    id: 'PYSEC-2023-223',
    title: 'Prototype Pollution in PyYAML',
    severity: 'medium',
    description: 'PyYAML vulnerable to Arbitrary Code Execution via YAML deserialization',
    packageName: 'pyyaml',
    affectedVersions: '<6.0',
    fixedVersions: '>=6.0',
    url: 'https://osv.dev/vulnerability/PYSEC-2023-223'
  },
  {
    id: 'PYSEC-2022-42951',
    title: 'Regular Expression Denial in requests',
    severity: 'low',
    description: 'requests library vulnerable to CRLF injection',
    packageName: 'requests',
    affectedVersions: '<2.28.0',
    fixedVersions: '>=2.28.0',
    url: 'https://osv.dev/vulnerability/PYSEC-2022-42951'
  },
  {
    id: 'PYSEC-2023-120',
    title: 'Improper Certificate Validation in urllib3',
    severity: 'medium',
    description: 'urllib3 before 1.26.5 does not remove CRLF sequences from HTTP headers',
    packageName: 'urllib3',
    affectedVersions: '<1.26.5',
    fixedVersions: '>=1.26.5',
    url: 'https://osv.dev/vulnerability/PYSEC-2023-120'
  },
  {
    id: 'CVE-2023-25577',
    title: 'HTTP Request Smuggling in Werkzeug',
    severity: 'medium',
    description: 'Werkzeug HTTP server vulnerable to request smuggling',
    packageName: 'werkzeug',
    affectedVersions: '<2.2.3',
    fixedVersions: '>=2.2.3',
    url: 'https://nvd.nist.gov/vuln/detail/CVE-2023-25577'
  }
]

export interface AdvisoryDatabase {
  lookup(packageName: string, version: string): VulnerabilityInfo[]
  hasSeverity(severity: 'low' | 'medium' | 'high' | 'critical'): AdvisoryDBEntry[]
  getAllEntries(): AdvisoryDBEntry[]
}

export class StubAdvisoryDatabase implements AdvisoryDatabase {
  private entries: AdvisoryDBEntry[] = []

  constructor(entries?: AdvisoryDBEntry[]) {
    this.entries = entries ?? STUB_ADVISORIES
  }

  lookup(packageName: string, version: string): VulnerabilityInfo[] {
    const normalizedName = packageName.toLowerCase()
    return this.entries
      .filter(e => e.packageName.toLowerCase() === normalizedName)
      .filter(e => this.isVersionAffected(version, e.affectedVersions))
      .map(e => ({
        id: e.id,
        title: e.title,
        severity: e.severity,
        description: e.description,
        affectedVersions: e.affectedVersions,
        fixedVersions: e.fixedVersions,
        url: e.url
      }))
  }

  hasSeverity(severity: 'low' | 'medium' | 'high' | 'critical'): AdvisoryDBEntry[] {
    return this.entries.filter(e => e.severity === severity)
  }

  getAllEntries(): AdvisoryDBEntry[] {
    return [...this.entries]
  }

  private isVersionAffected(version: string, affectedRange: string): boolean {
    try {
      const cleanVersion = this.extractVersion(version)
      if (!cleanVersion) return false

      const ranges = affectedRange.split('||').map(r => r.trim())
      for (const range of ranges) {
        if (this.checkSingleRange(cleanVersion, range)) {
          return true
        }
      }
      return false
    } catch {
      return this.simpleAffectedCheck(version, affectedRange)
    }
  }

  private checkSingleRange(version: string[], range: string): boolean {
    const parts = range.split(/\s+/).filter(p => p)
    for (const part of parts) {
      if (!this.compareVersion(version, part)) {
        return false
      }
    }
    return parts.length > 0
  }

  private compareVersion(version: number[], spec: string): boolean {
    let op = '=='
    let verStr = spec

    if (spec.startsWith('>=')) { op = '>='; verStr = spec.slice(2) }
    else if (spec.startsWith('<=')) { op = '<='; verStr = spec.slice(2) }
    else if (spec.startsWith('>')) { op = '>'; verStr = spec.slice(1) }
    else if (spec.startsWith('<')) { op = '<'; verStr = spec.slice(1) }
    else if (spec.startsWith('==')) { op = '=='; verStr = spec.slice(2) }
    else if (spec.startsWith('!=')) { op = '!='; verStr = spec.slice(2) }

    const specParts = this.extractVersion(verStr)
    if (!specParts) return false

    for (let i = 0; i < Math.max(version.length, specParts.length); i++) {
      const a = version[i] ?? 0
      const b = specParts[i] ?? 0
      if (a !== b) {
        switch (op) {
          case '>=': return a > b
          case '<=': return a < b
          case '>': return a > b
          case '<': return a < b
          case '==': return false
          case '!=': return true
        }
      }
    }
    return op === '>=' || op === '<=' || op === '=='
  }

  private extractVersion(v: string): number[] | null {
    const match = v.match(/(\d+)(?:\.(\d+))?(?:\.(\d+))?/)
    if (!match) return null
    return [parseInt(match[1]) || 0, parseInt(match[2]) || 0, parseInt(match[3]) || 0]
  }

  private simpleAffectedCheck(_version: string, _affected: string): boolean {
    const random = Math.random()
    return random < 0.02
  }
}

const defaultAdvisoryDB = new StubAdvisoryDatabase()

export function getVulnerabilities(packageName: string, version: string): VulnerabilityInfo[] {
  return defaultAdvisoryDB.lookup(packageName, version)
}

export function hasVulnerabilities(packageName: string, version: string): boolean {
  return getVulnerabilities(packageName, version).length > 0
}

export function getMaxSeverity(vulns: VulnerabilityInfo[]): 'low' | 'medium' | 'high' | 'critical' | undefined {
  if (vulns.length === 0) return undefined
  const order: Record<string, number> = { critical: 4, high: 3, medium: 2, low: 1 }
  return vulns.reduce((max, v) => order[v.severity] > (order[max ?? 'low'] ?? 0) ? v.severity : max, undefined as unknown as 'low' | 'medium' | 'high' | 'critical' | undefined)
}
