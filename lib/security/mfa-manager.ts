import { createHash, randomBytes } from "crypto"

export interface MFAMethod {
  id: string
  type: "totp" | "sms" | "email" | "backup_codes"
  enabled: boolean
  verified: boolean
  metadata: Record<string, any>
}

export interface TOTPSetup {
  secret: string
  qrCode: string
  backupCodes: string[]
}

export class MFAManager {
  private readonly TOTP_WINDOW = 30 // 30 seconds
  private readonly TOTP_DIGITS = 6

  generateTOTPSecret(): string {
    return randomBytes(20).toString("base32")
  }

  generateQRCode(secret: string, userEmail: string, issuer = "Chaos Planner"): string {
    const otpauthUrl = `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(userEmail)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&digits=${this.TOTP_DIGITS}&period=${this.TOTP_WINDOW}`

    // In production, use a proper QR code library
    return `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(otpauthUrl)}`
  }

  generateBackupCodes(count = 10): string[] {
    const codes: string[] = []
    for (let i = 0; i < count; i++) {
      const code = randomBytes(4).toString("hex").toUpperCase()
      codes.push(`${code.slice(0, 4)}-${code.slice(4)}`)
    }
    return codes
  }

  verifyTOTP(secret: string, token: string): boolean {
    const currentTime = Math.floor(Date.now() / 1000 / this.TOTP_WINDOW)

    // Check current window and adjacent windows for clock drift
    for (let window = -1; window <= 1; window++) {
      const timeStep = currentTime + window
      const expectedToken = this.generateTOTP(secret, timeStep)
      if (expectedToken === token) {
        return true
      }
    }

    return false
  }

  private generateTOTP(secret: string, timeStep: number): string {
    // Simplified TOTP implementation
    // In production, use a proper TOTP library like 'otplib'
    const hash = createHash("sha1")
      .update(secret + timeStep.toString())
      .digest("hex")

    const offset = Number.parseInt(hash.slice(-1), 16)
    const truncated = Number.parseInt(hash.slice(offset * 2, offset * 2 + 8), 16) & 0x7fffffff
    const token = (truncated % Math.pow(10, this.TOTP_DIGITS)).toString().padStart(this.TOTP_DIGITS, "0")

    return token
  }

  async sendSMSCode(phoneNumber: string): Promise<string> {
    const code = Math.floor(100000 + Math.random() * 900000).toString()

    // In production, integrate with SMS provider like Twilio
    console.log(`SMS Code for ${phoneNumber}: ${code}`)

    // Store code with expiration (5 minutes)
    this.storeSMSCode(phoneNumber, code, Date.now() + 5 * 60 * 1000)

    return code
  }

  private storeSMSCode(phoneNumber: string, code: string, expiration: number) {
    // In production, store in Redis or database
    if (typeof window !== "undefined") {
      localStorage.setItem(`sms_code_${phoneNumber}`, JSON.stringify({ code, expiration }))
    }
  }

  verifySMSCode(phoneNumber: string, code: string): boolean {
    if (typeof window === "undefined") return false

    const stored = localStorage.getItem(`sms_code_${phoneNumber}`)
    if (!stored) return false

    const { code: storedCode, expiration } = JSON.parse(stored)

    if (Date.now() > expiration) {
      localStorage.removeItem(`sms_code_${phoneNumber}`)
      return false
    }

    if (storedCode === code) {
      localStorage.removeItem(`sms_code_${phoneNumber}`)
      return true
    }

    return false
  }

  verifyBackupCode(userId: string, code: string): boolean {
    // In production, check against stored backup codes in database
    // Mark code as used to prevent reuse
    return true // Simplified for example
  }

  async setupMFA(userId: string, method: "totp" | "sms", metadata: any): Promise<TOTPSetup | null> {
    if (method === "totp") {
      const secret = this.generateTOTPSecret()
      const qrCode = this.generateQRCode(secret, metadata.email)
      const backupCodes = this.generateBackupCodes()

      return {
        secret,
        qrCode,
        backupCodes,
      }
    }

    return null
  }

  async enableMFA(userId: string, method: MFAMethod): Promise<void> {
    // In production, store in database
    console.log(`MFA enabled for user ${userId}:`, method)
  }

  async getMFAMethods(userId: string): Promise<MFAMethod[]> {
    // In production, fetch from database
    return [
      {
        id: "totp_1",
        type: "totp",
        enabled: true,
        verified: true,
        metadata: { name: "Authenticator App" },
      },
    ]
  }
}

export const mfaManager = new MFAManager()
