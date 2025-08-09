# How to Fix Your Black Screen Posts

The issue is that your older posts have broken URLs in the database. Here's how to fix it:

## Quick Fix - Upload New Posts

1. Open the app
2. Go to the Upload tab (blue + button)
3. Take a new photo or select from gallery
4. Add a caption
5. Hit "Post"

New posts will work correctly!

## Understanding the Issue

Your older posts were uploaded with a bug that created folders instead of files in Supabase storage. That's why they show as black screens - the URLs exist but point to empty folders.

## To Fix Old Posts

You'll need to:
1. Re-upload the original images through the app
2. Or delete the old posts and create new ones

## Check if New Posts Work

After uploading a new post:
1. Go to Profile tab
2. You should see your new post with the image visible
3. If it works, the fix is successful!

## Technical Details

- Old posts have URLs like: `.../posts/posts/[id]/...` (broken structure)
- New posts have URLs like: `.../posts/[id].jpg` (correct structure)
- The app now automatically fixes the URL structure when uploading