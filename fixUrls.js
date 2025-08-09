// Script to fix incorrect URLs in database
import { supabase } from './utils/supabase.js';

async function fixUrls() {
  console.log('🔧 Fixing incorrect media URLs in database...\n');
  
  // Get all posts with incorrect URLs
  const { data: posts, error } = await supabase
    .from('posts')
    .select('id, media_url, thumbnail_url')
    .or('media_url.like.%posts/posts/%,thumbnail_url.like.%thumbnails/thumbnails/%');
    
  if (error) {
    console.error('Error fetching posts:', error);
    return;
  }
  
  console.log(`Found ${posts.length} posts with incorrect URLs to fix\n`);
  
  let fixed = 0;
  let failed = 0;
  
  for (const post of posts) {
    console.log(`Fixing post ${post.id}...`);
    
    const updates = {};
    
    // Fix media_url if needed
    if (post.media_url && post.media_url.includes('posts/posts/')) {
      updates.media_url = post.media_url.replace('posts/posts/', 'posts/');
      console.log(`  Old media URL: ${post.media_url}`);
      console.log(`  New media URL: ${updates.media_url}`);
    }
    
    // Fix thumbnail_url if needed
    if (post.thumbnail_url && post.thumbnail_url.includes('thumbnails/thumbnails/')) {
      updates.thumbnail_url = post.thumbnail_url.replace('thumbnails/thumbnails/', 'thumbnails/');
      console.log(`  Old thumbnail URL: ${post.thumbnail_url}`);
      console.log(`  New thumbnail URL: ${updates.thumbnail_url}`);
    }
    
    // Update the post
    if (Object.keys(updates).length > 0) {
      const { error: updateError } = await supabase
        .from('posts')
        .update(updates)
        .eq('id', post.id);
        
      if (updateError) {
        console.error(`  ❌ Failed to update: ${updateError.message}`);
        failed++;
      } else {
        console.log(`  ✅ Updated successfully`);
        fixed++;
      }
    }
    
    console.log('');
  }
  
  console.log(`\n📊 Results:`);
  console.log(`  Fixed: ${fixed} posts`);
  console.log(`  Failed: ${failed} posts`);
  
  // Verify fix
  console.log('\n🔍 Verifying fixes...');
  const { data: stillBroken } = await supabase
    .from('posts')
    .select('id')
    .or('media_url.like.%posts/posts/%,thumbnail_url.like.%thumbnails/thumbnails/%');
    
  if (stillBroken && stillBroken.length > 0) {
    console.log(`⚠️  Still ${stillBroken.length} posts with incorrect URLs`);
  } else {
    console.log('✅ All URLs are now correct!');
  }
}

fixUrls().catch(console.error);