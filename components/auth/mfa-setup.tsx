"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Shield, Smartphone, Mail, Key, Copy, Check } from "lucide-react"
import { mfaManager } from "@/lib/security/mfa-manager"

interface MFASetupProps {
  userId: string
  userEmail: string
  onComplete: () => void
}

export function MFASetup({ userId, userEmail, onComplete }: MFASetupProps) {
  const [activeTab, setActiveTab] = useState("totp")
  const [totpSetup, setTotpSetup] = useState<any>(null)
  const [verificationCode, setVerificationCode] = useState("")
  const [phoneNumber, setPhoneNumber] = useState("")
  const [smsCode, setSmsCode] = useState("")
  const [isVerifying, setIsVerifying] = useState(false)
  const [copiedCodes, setCopiedCodes] = useState<Set<string>>(new Set())

  const setupTOTP = async () => {
    try {
      const setup = await mfaManager.setupMFA(userId, "totp", { email: userEmail })
      setTotpSetup(setup)
    } catch (error) {
      console.error("Failed to setup TOTP:", error)
    }
  }

  const verifyTOTP = async () => {
    if (!totpSetup || !verificationCode) return

    setIsVerifying(true)
    try {
      const isValid = mfaManager.verifyTOTP(totpSetup.secret, verificationCode)
      if (isValid) {
        await mfaManager.enableMFA(userId, {
          id: "totp_1",
          type: "totp",
          enabled: true,
          verified: true,
          metadata: { secret: totpSetup.secret },
        })
        onComplete()
      } else {
        alert("Invalid verification code. Please try again.")
      }
    } catch (error) {
      console.error("TOTP verification failed:", error)
    } finally {
      setIsVerifying(false)
    }
  }

  const sendSMSCode = async () => {
    if (!phoneNumber) return

    try {
      await mfaManager.sendSMSCode(phoneNumber)
      alert("SMS code sent!")
    } catch (error) {
      console.error("Failed to send SMS:", error)
    }
  }

  const verifySMS = async () => {
    if (!phoneNumber || !smsCode) return

    setIsVerifying(true)
    try {
      const isValid = mfaManager.verifySMSCode(phoneNumber, smsCode)
      if (isValid) {
        await mfaManager.enableMFA(userId, {
          id: "sms_1",
          type: "sms",
          enabled: true,
          verified: true,
          metadata: { phoneNumber },
        })
        onComplete()
      } else {
        alert("Invalid SMS code. Please try again.")
      }
    } catch (error) {
      console.error("SMS verification failed:", error)
    } finally {
      setIsVerifying(false)
    }
  }

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text)
    setCopiedCodes((prev) => new Set([...prev, id]))
    setTimeout(() => {
      setCopiedCodes((prev) => {
        const newSet = new Set(prev)
        newSet.delete(id)
        return newSet
      })
    }, 2000)
  }

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="h-5 w-5" />
          Set Up Multi-Factor Authentication
        </CardTitle>
        <CardDescription>Add an extra layer of security to your account by enabling MFA</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="totp" className="flex items-center gap-2">
              <Smartphone className="h-4 w-4" />
              Authenticator App
            </TabsTrigger>
            <TabsTrigger value="sms" className="flex items-center gap-2">
              <Mail className="h-4 w-4" />
              SMS
            </TabsTrigger>
            <TabsTrigger value="backup" className="flex items-center gap-2">
              <Key className="h-4 w-4" />
              Backup Codes
            </TabsTrigger>
          </TabsList>

          <TabsContent value="totp" className="space-y-4">
            <div className="text-sm text-muted-foreground">
              Use an authenticator app like Google Authenticator, Authy, or 1Password to generate verification codes.
            </div>

            {!totpSetup ? (
              <Button onClick={setupTOTP} className="w-full">
                Set Up Authenticator App
              </Button>
            ) : (
              <div className="space-y-4">
                <div className="text-center">
                  <div className="mb-4">
                    <img
                      src={totpSetup.qrCode || "/placeholder.svg"}
                      alt="QR Code"
                      className="mx-auto border rounded-lg"
                    />
                  </div>
                  <div className="text-sm text-muted-foreground mb-2">
                    Can't scan the QR code? Enter this secret manually:
                  </div>
                  <div className="font-mono text-sm bg-muted p-2 rounded border break-all">{totpSetup.secret}</div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="verification-code">Enter verification code from your app</Label>
                  <Input
                    id="verification-code"
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value)}
                    placeholder="000000"
                    maxLength={6}
                  />
                </div>

                <Button onClick={verifyTOTP} disabled={!verificationCode || isVerifying} className="w-full">
                  {isVerifying ? "Verifying..." : "Verify and Enable"}
                </Button>

                {totpSetup.backupCodes && (
                  <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <h4 className="font-semibold text-yellow-800 mb-2">Save Your Backup Codes</h4>
                    <p className="text-sm text-yellow-700 mb-3">
                      Store these codes in a safe place. You can use them to access your account if you lose your
                      authenticator device.
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {totpSetup.backupCodes.map((code: string, index: number) => (
                        <div key={index} className="flex items-center justify-between bg-white p-2 rounded border">
                          <span className="font-mono text-sm">{code}</span>
                          <Button size="sm" variant="ghost" onClick={() => copyToClipboard(code, `backup-${index}`)}>
                            {copiedCodes.has(`backup-${index}`) ? (
                              <Check className="h-3 w-3" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </TabsContent>

          <TabsContent value="sms" className="space-y-4">
            <div className="text-sm text-muted-foreground">
              Receive verification codes via SMS. Note: SMS is less secure than authenticator apps.
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone-number">Phone Number</Label>
              <Input
                id="phone-number"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="+1 (555) 123-4567"
              />
            </div>

            <Button onClick={sendSMSCode} disabled={!phoneNumber} className="w-full">
              Send SMS Code
            </Button>

            <div className="space-y-2">
              <Label htmlFor="sms-code">Enter SMS Code</Label>
              <Input
                id="sms-code"
                value={smsCode}
                onChange={(e) => setSmsCode(e.target.value)}
                placeholder="123456"
                maxLength={6}
              />
            </div>

            <Button onClick={verifySMS} disabled={!smsCode || isVerifying} className="w-full">
              {isVerifying ? "Verifying..." : "Verify and Enable"}
            </Button>
          </TabsContent>

          <TabsContent value="backup" className="space-y-4">
            <div className="text-sm text-muted-foreground">
              Backup codes allow you to access your account if you lose access to your primary MFA method.
            </div>

            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h4 className="font-semibold text-blue-800 mb-2">Important Notes</h4>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>• Each backup code can only be used once</li>
                <li>• Store these codes in a secure location</li>
                <li>• Generate new codes if you suspect they've been compromised</li>
                <li>• You'll receive new backup codes when you set up your primary MFA method</li>
              </ul>
            </div>

            <Badge variant="secondary" className="w-full justify-center py-2">
              Backup codes will be generated when you complete MFA setup
            </Badge>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}
