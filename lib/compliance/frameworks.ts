export const COMPLIANCE_FRAMEWORKS = {
  GDPR: {
    name: "General Data Protection Regulation",
    description: "EU data protection and privacy regulation",
    requirements: {
      dataRetention: 365 * 6, // 6 years in days
      rightToBeforgotten: true,
      dataPortability: true,
      consentTracking: true,
      breachNotification: 72, // hours
      dpoRequired: true,
    },
    auditRequirements: [
      "data_access",
      "data_modification",
      "data_deletion",
      "consent_given",
      "consent_withdrawn",
      "data_export",
      "user_login",
      "user_logout",
      "password_change",
    ],
  },
  SOX: {
    name: "Sarbanes-Oxley Act",
    description: "US financial reporting compliance",
    requirements: {
      dataRetention: 365 * 7, // 7 years
      financialDataProtection: true,
      accessControls: true,
      changeManagement: true,
      segregationOfDuties: true,
    },
    auditRequirements: [
      "financial_data_access",
      "financial_data_modification",
      "user_role_change",
      "permission_change",
      "system_configuration_change",
      "backup_creation",
      "backup_restoration",
    ],
  },
  HIPAA: {
    name: "Health Insurance Portability and Accountability Act",
    description: "US healthcare data protection",
    requirements: {
      dataRetention: 365 * 6, // 6 years
      encryptionRequired: true,
      accessControls: true,
      minimumNecessary: true,
      businessAssociateAgreements: true,
    },
    auditRequirements: [
      "phi_access",
      "phi_modification",
      "phi_transmission",
      "user_authentication",
      "failed_login_attempt",
      "data_backup",
      "system_maintenance",
    ],
  },
  ISO27001: {
    name: "ISO/IEC 27001",
    description: "Information security management standard",
    requirements: {
      dataRetention: 365 * 3, // 3 years
      riskAssessment: true,
      securityControls: true,
      incidentManagement: true,
      continuityPlanning: true,
    },
    auditRequirements: [
      "security_event",
      "access_control_change",
      "vulnerability_detected",
      "security_incident",
      "system_update",
      "configuration_change",
    ],
  },
} as const

export type ComplianceFramework = keyof typeof COMPLIANCE_FRAMEWORKS

export interface ComplianceSettings {
  enabledFrameworks: ComplianceFramework[]
  dataRetentionDays: number
  automaticDeletion: boolean
  encryptAuditLogs: boolean
  realTimeMonitoring: boolean
  alertThresholds: {
    failedLogins: number
    dataExports: number
    privilegedAccess: number
  }
  reportingSchedule: {
    daily: boolean
    weekly: boolean
    monthly: boolean
    quarterly: boolean
  }
}
