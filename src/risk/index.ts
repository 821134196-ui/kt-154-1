export * from './advisory'
export * from './license'
export * from './deprecated'
export * from './size'

import type { RiskFlags, Ecosystem, VulnerabilityInfo } from '../types'
import { getVulnerabilities, getMaxSeverity } from './advisory'
import { getLicenseInfo, getLicenseRisk } from './license'
import { isDeprecated } from './deprecated'
import { getPackageSize } from './size'

export function emptyRiskFlags(): RiskFlags {
  return {
    isDeprecated: false,
    hasVulnerabilities: false,
    vulnCount: 0
  }
}

export function getRiskFlags(
  packageName: string,
  version: string,
  ecosystem: Ecosystem
): RiskFlags {
  const vulns: VulnerabilityInfo[] = getVulnerabilities(packageName, version)
  const license = getLicenseInfo(packageName)
  const size = getPackageSize(packageName, version)
  const deprecated = isDeprecated(packageName, ecosystem)

  return {
    isDeprecated: deprecated,
    hasVulnerabilities: vulns.length > 0,
    vulnCount: vulns.length,
    vulnMaxSeverity: getMaxSeverity(vulns),
    license,
    licenseRisk: getLicenseRisk(license),
    size
  }
}
