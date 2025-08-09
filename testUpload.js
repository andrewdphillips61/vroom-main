// Test proper file upload
import { supabase } from './utils/supabase.js';
import fetch from 'node-fetch';
import { v4 as uuidv4 } from 'uuid';

async function testUpload() {
  // Create a simple test image (1x1 red pixel)
  const base64Image = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==';
  const buffer = Buffer.from(base64Image, 'base64');
  
  const fileName = `test-${uuidv4()}.png`;
  
  console.log('Uploading test file:', fileName);
  
  const { data, error } = await supabase.storage
    .from('posts')
    .upload(fileName, buffer, {
      contentType: 'image/png',
      upsert: false
    });
    
  if (error) {
    console.error('Upload error:', error);
    return;
  }
  
  console.log('Upload successful:', data);
  
  // Get public URL
  const { data: { publicUrl } } = supabase.storage
    .from('posts')
    .getPublicUrl(fileName);
    
  console.log('Public URL:', publicUrl);
  
  // Test if URL works
  const response = await fetch(publicUrl);
  console.log('URL Status:', response.status);
  console.log('Content-Type:', response.headers.get('content-type'));
  const size = response.headers.get('content-length');
  console.log('Content-Length:', size);
  
  if (size > 0) {
    console.log('✅ File uploaded and accessible!');
  } else {
    console.log('❌ File uploaded but not accessible');
  }
}

testUpload().catch(console.error);