import { type NextRequest, NextResponse } from "next/server"
import { ssoManager } from "@/lib/auth/sso-providers"
import { threatDetection } from "@/lib/security/threat-detection"

export async function GET(request: NextRequest, { params }: { params: { provider: string } }) {
  try {
    const { provider } = params
    const { searchParams } = new URL(request.url)
    const code = searchParams.get("code")
    const state = searchParams.get("state")
    const error = searchParams.get("error")

    // Log security event
    await threatDetection.analyzeSecurityEvent({
      userId: "unknown",
      type: "login_attempt",
      details: { provider, hasCode: !!code, hasError: !!error },
      ipAddress: request.ip || "unknown",
      userAgent: request.headers.get("user-agent") || "unknown",
    })

    if (error) {
      return NextResponse.redirect(new URL(`/login?error=${encodeURIComponent(error)}`, request.url))
    }

    if (!code || !state) {
      // Initiate SSO flow
      const redirectUri = new URL(`/api/auth/sso/${provider}`, request.url).toString()
      const authUrl = ssoManager.generateAuthUrl(provider, redirectUri)
      return NextResponse.redirect(authUrl)
    }

    // Exchange code for token
    const tokenResponse = await ssoManager.exchangeCodeForToken(provider, code, state)
    const userInfo = await ssoManager.getUserInfo(provider, tokenResponse.access_token)

    // Create or update user in database
    const user = await createOrUpdateSSOUser(userInfo, provider)

    // Generate JWT token
    const token = await generateJWTToken(user)

    // Set secure cookie
    const response = NextResponse.redirect(new URL("/dashboard", request.url))
    response.cookies.set("auth_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 24 * 60 * 60, // 24 hours
    })

    return response
  } catch (error) {
    console.error("SSO authentication error:", error)
    return NextResponse.redirect(new URL("/login?error=sso_failed", request.url))
  }
}

async function createOrUpdateSSOUser(userInfo: any, provider: string) {
  // In production, integrate with your user database
  return {
    id: `sso_${provider}_${userInfo.id}`,
    email: userInfo.email,
    name: userInfo.name || `${userInfo.given_name} ${userInfo.family_name}`,
    avatar: userInfo.picture,
    ssoProvider: provider,
    ssoId: userInfo.id,
  }
}

async function generateJWTToken(user: any): Promise<string> {
  // In production, use proper JWT library like 'jsonwebtoken'
  const payload = {
    userId: user.id,
    email: user.email,
    name: user.name,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 24 * 60 * 60, // 24 hours
  }

  return btoa(JSON.stringify(payload))
}
