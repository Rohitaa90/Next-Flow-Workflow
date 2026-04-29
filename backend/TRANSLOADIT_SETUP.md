# Transloadit Integration Guide

## Overview

This project uses Transloadit for cloud-based media processing and storage. When Transloadit API keys are configured, processed images (from crop operations) and extracted frames (from video operations) are automatically uploaded to Transloadit's cloud storage instead of being stored locally.

## Setup Instructions

### 1. Get Transloadit API Credentials

1. Go to [transloadit.com](https://transloadit.com)
2. Sign up for a free account
3. Navigate to your API Dashboard
4. Copy your **Auth Key** and **Auth Secret**

### 2. Configure Environment Variables

Add to `.env.local` or `.env`:

```bash
TRANSLOADIT_KEY=your_auth_key_here
TRANSLOADIT_SECRET=your_auth_secret_here
```

### 3. Optional: Configure Transloadit Bucket

By default, files are uploaded to a bucket named `galaxy-ai-media`. To use a different bucket:

```bash
TRANSLOADIT_BUCKET=your-bucket-name
```

## How It Works

### Without Transloadit (Fallback Mode)
When `TRANSLOADIT_KEY` is not set:
- Processed images saved to `/public/media/crop-*.jpg`
- Extracted frames saved to `/public/media/frame-*.jpg`
- Files served via Next.js public directory
- Storage: Local disk

### With Transloadit (Cloud Mode)
When `TRANSLOADIT_KEY` is configured:
- Images are downloaded to `/tmp/media` (temporary)
- Processed via FFmpeg
- Uploaded to Transloadit cloud
- Files returned as HTTPS URLs (e.g., `https://transloadit-cdn.example.com/...`)
- Temporary files automatically cleaned up
- Storage: Transloadit cloud

## Workflow Examples

### Example 1: Crop Image
```
Frontend: Upload image → Set crop params (10%, 20%, 50%, 70%)
         ↓
Backend: Download image → Apply FFmpeg crop
         ↓
If TRANSLOADIT_KEY set:
  - Upload to Transloadit → Return cloud URL
Else:
  - Save to /public/media → Return local URL
         ↓
Frontend: Display cropped image from URL
```

### Example 2: Extract Frame
```
Frontend: Upload video → Set timestamp (50% or 15 seconds)
         ↓
Backend: Download video → Extract frame via FFmpeg
         ↓
If TRANSLOADIT_KEY set:
  - Upload to Transloadit → Return cloud URL
Else:
  - Save to /public/media → Return local URL
         ↓
Frontend: Display extracted frame from URL
```

## Verifying Configuration

### Check Transloadit Health

```bash
curl http://localhost:3001/api/health/transloadit \
  -H "Authorization: Bearer <clerk_token>"
```

Response when configured and connected:
```json
{
  "status": "connected",
  "message": "Transloadit is connected and working",
  "configured": true,
  "connected": true,
  "fallback": "local"
}
```

Response when not configured:
```json
{
  "status": "unconfigured",
  "message": "Transloadit not configured (TRANSLOADIT_KEY and TRANSLOADIT_SECRET missing)",
  "configured": false,
  "fallback": "local"
}
```

## API Responses

All node execution responses include a `storage` field:

```json
{
  "success": true,
  "output": "https://transloadit-cdn.example.com/crop-1234567890-abc.jpg",
  "message": "Successfully cropped image...",
  "size": 15234,
  "storage": "cloud",  // or "local"
  "croppingParams": { ... }
}
```

## Rate Limiting & Quotas

Transloadit free tier includes:
- **100 assemblies/month**
- **2GB bandwidth/month**
- Public file storage

For production:
- Monitor usage in Transloadit Dashboard
- Consider upgrading plan as needed
- Set up usage alerts

## Troubleshooting

### "Transloadit API keys not configured"
- Verify `TRANSLOADIT_KEY` and `TRANSLOADIT_SECRET` in `.env.local`
- Restart backend server after adding keys
- Check `/api/health/transloadit` endpoint

### Upload failures
- Check Transloadit dashboard for account status
- Verify API key permissions
- Check backend logs for detailed error messages
- Ensure network can reach transloadit.com

### Files not appearing in Transloadit
- Verify credentials are correct
- Check `TRANSLOADIT_BUCKET` environment variable
- Review Transloadit Assembly history in dashboard

## Security Notes

1. **Never commit credentials** - Keep `.env.local` in `.gitignore`
2. **Rotate keys periodically** - Use Transloadit dashboard
3. **Use HTTPS only** - All production URLs are HTTPS
4. **Limit bucket access** - Configure bucket policies in Transloadit

## Cost Optimization

### Minimize Transloadit Usage
1. Pre-process images on frontend when possible
2. Set appropriate quality levels
3. Clean up unused files via Transloadit dashboard
4. Monitor monthly usage

### Storage Strategies
- Development: Use local storage (no TRANSLOADIT_KEY)
- Staging: Use Transloadit with monitoring
- Production: Use Transloadit with backup/archive strategy

## Migration Between Storage Modes

### Local → Transloadit
1. Add environment variables
2. Restart backend
3. New operations use Transloadit
4. Existing local files remain unchanged

### Transloadit → Local
1. Remove environment variables
2. Restart backend
3. New operations use local storage
4. Transloadit files remain in cloud (can download if needed)

## API Endpoints

### Health Check
- **GET** `/api/health/transloadit` - Check Transloadit configuration and connection

### Crop Image (via Workflow)
- **POST** `/api/workflows/[id]/execute` - Execute workflow with crop node
- Response includes `storage` field indicating cloud or local

### Extract Frame (via Workflow)
- **POST** `/api/workflows/[id]/execute` - Execute workflow with extract frame node
- Response includes `storage` field indicating cloud or local

## Advanced Configuration

### Custom Transloadit Templates

Currently using simple direct upload. For advanced features:

1. Create Transloadit Template in dashboard
2. Update `transloadit-utils.ts` to use template ID
3. Example: Auto-resize, watermark, format conversion

```typescript
// Future enhancement:
transloadit.addStep('image_optimizer', {
  use: ':previous',
  robot: '/image/optimize',
  quality: 85,
});
```

## Support

For issues:
1. Check backend logs: `/tmp/transloadit.log`
2. Visit [Transloadit Docs](https://transloadit.com/docs/)
3. Contact Transloadit support via dashboard
