// Debug script to test the entire upload flow
import { supabase } from './utils/supabase.js';
import { v4 as uuidv4 } from 'uuid';
import fetch from 'node-fetch';
import fs from 'fs';

async function debugUpload() {
  console.log('🔍 DEBUGGING UPLOAD PROCESS\n');
  
  // Step 1: Check if we're authenticated
  const { data: { session }, error: authError } = await supabase.auth.getSession();
  
  if (!session) {
    console.log('❌ Not authenticated. You need to login first in the app.');
    console.log('\nTo fix:');
    console.log('1. Open the app');
    console.log('2. Login with your account');
    console.log('3. Then try uploading\n');
    return;
  }
  
  console.log('✅ Authenticated as:', session.user.email);
  console.log('User ID:', session.user.id);
  
  // Step 2: Check storage bucket permissions
  console.log('\n📦 Checking storage buckets...');
  
  const buckets = ['posts', 'thumbnails'];
  
  for (const bucket of buckets) {
    console.log(`\nChecking ${bucket} bucket:`);
    
    // Try to list files
    const { data: files, error: listError } = await supabase.storage
      .from(bucket)
      .list('', { limit: 1 });
    
    if (listError) {
      console.log(`  ❌ Cannot list files: ${listError.message}`);
    } else {
      console.log(`  ✅ Can list files (found ${files?.length || 0})`);
    }
  }
  
  // Step 3: Test actual upload with a small test image
  console.log('\n🚀 Testing file upload...');
  
  // Create a 1x1 red pixel PNG
  const redPixel = Buffer.from(
    '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154185763f8cfc000000101010018dd8db40000000049454e44ae426082',
    'hex'
  );
  
  const testFileName = `test-${Date.now()}.png`;
  
  console.log(`Uploading test file: ${testFileName}`);
  
  const { data: uploadData, error: uploadError } = await supabase.storage
    .from('posts')
    .upload(testFileName, redPixel, {
      contentType: 'image/png',
      upsert: true,
      cacheControl: '3600'
    });
  
  if (uploadError) {
    console.log('❌ Upload failed:', uploadError.message);
    console.log('\nPossible issues:');
    console.log('1. Storage bucket RLS policies may be blocking uploads');
    console.log('2. You need to be authenticated to upload');
    console.log('3. The bucket may not exist or have wrong permissions');
    return;
  }
  
  console.log('✅ Upload successful!');
  console.log('File path:', uploadData.path);
  
  // Step 4: Get public URL and test it
  const { data: { publicUrl } } = supabase.storage
    .from('posts')
    .getPublicUrl(testFileName);
  
  console.log('\n🔗 Public URL:', publicUrl);
  
  // Test if the URL actually works
  console.log('Testing if URL is accessible...');
  const response = await fetch(publicUrl);
  
  console.log('HTTP Status:', response.status);
  const contentLength = response.headers.get('content-length');
  console.log('File size:', contentLength, 'bytes');
  
  if (response.status === 200 && parseInt(contentLength) > 0) {
    console.log('✅ File is accessible via public URL!');
  } else {
    console.log('❌ File uploaded but not accessible');
  }
  
  // Step 5: Test creating a post record
  console.log('\n📝 Testing post creation...');
  
  const { data: postData, error: postError } = await supabase
    .from('posts')
    .insert([{
      author_id: session.user.id,
      media_url: publicUrl,
      content: 'Test post from debug script',
      created_at: new Date().toISOString()
    }])
    .select()
    .single();
  
  if (postError) {
    console.log('❌ Failed to create post:', postError.message);
  } else {
    console.log('✅ Post created successfully!');
    console.log('Post ID:', postData.id);
  }
  
  // Step 6: Clean up test file
  console.log('\n🧹 Cleaning up test file...');
  const { error: deleteError } = await supabase.storage
    .from('posts')
    .remove([testFileName]);
  
  if (deleteError) {
    console.log('⚠️  Could not delete test file:', deleteError.message);
  } else {
    console.log('✅ Test file cleaned up');
  }
  
  // Summary
  console.log('\n📊 SUMMARY:');
  console.log('- Authentication:', session ? '✅' : '❌');
  console.log('- File upload:', !uploadError ? '✅' : '❌');
  console.log('- Public URL access:', response.status === 200 ? '✅' : '❌');
  console.log('- Database insert:', !postError ? '✅' : '❌');
  
  if (!uploadError && response.status === 200 && !postError) {
    console.log('\n✅ Everything is working! You should be able to upload posts from the app.');
  } else {
    console.log('\n❌ There are issues that need to be fixed.');
  }
}

debugUpload().catch(console.error);