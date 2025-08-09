// Test script to check actual URLs in database
import { supabase } from './utils/supabase.js';

async function testUrls() {
  // Get recent posts
  const { data: posts, error } = await supabase
    .from('posts')
    .select('id, media_url, thumbnail_url, created_at')
    .order('created_at', { ascending: false })
    .limit(3);
    
  if (error) {
    console.error('Error fetching posts:', error);
    return;
  }
  
  console.log('Recent posts and their URLs:\n');
  
  for (const post of posts) {
    console.log(`Post ID: ${post.id}`);
    console.log(`Created: ${post.created_at}`);
    console.log(`Media URL: ${post.media_url}`);
    console.log(`Thumbnail URL: ${post.thumbnail_url || 'None'}`);
    
    // Extract filename from URL if it exists
    if (post.media_url) {
      const urlParts = post.media_url.split('/');
      const filename = urlParts[urlParts.length - 1];
      console.log(`Filename: ${filename}`);
      
      // Check if file exists in storage
      const { data: files } = await supabase.storage
        .from('posts')
        .list('', { search: filename.split('?')[0] });
        
      if (files && files.length > 0) {
        console.log('✅ File exists in storage');
        
        // Generate correct public URL
        const { data: { publicUrl } } = supabase.storage
          .from('posts')
          .getPublicUrl(files[0].name);
          
        console.log(`Correct URL should be: ${publicUrl}`);
      } else {
        console.log('❌ File NOT found in storage');
        
        // Try without nested path
        const cleanFilename = filename.replace('posts/', '');
        const { data: files2 } = await supabase.storage
          .from('posts')
          .list('', { search: cleanFilename.split('?')[0] });
          
        if (files2 && files2.length > 0) {
          console.log('✅ Found file without nested path');
          const { data: { publicUrl } } = supabase.storage
            .from('posts')
            .getPublicUrl(files2[0].name);
          console.log(`Correct URL: ${publicUrl}`);
        }
      }
    }
    console.log('---\n');
  }
  
  // List actual files in storage
  console.log('Files in posts bucket:');
  const { data: storageFiles } = await supabase.storage
    .from('posts')
    .list('', { limit: 10 });
    
  if (storageFiles) {
    storageFiles.forEach(file => {
      const { data: { publicUrl } } = supabase.storage
        .from('posts')
        .getPublicUrl(file.name);
      console.log(`- ${file.name}`);
      console.log(`  URL: ${publicUrl}`);
    });
  }
}

testUrls().catch(console.error);