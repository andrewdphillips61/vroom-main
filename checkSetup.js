// Quick diagnostic script to check Supabase setup
import { supabase } from './utils/supabase.js';

async function checkSetup() {
  console.log('🔍 Checking Supabase setup...\n');
  
  // Check auth
  const { data: { session }, error: authError } = await supabase.auth.getSession();
  if (authError) {
    console.log('❌ Auth Error:', authError.message);
  } else if (session) {
    console.log('✅ Authenticated as:', session.user.email);
  } else {
    console.log('⚠️  Not authenticated');
  }
  
  // Check posts table
  const { data: posts, error: postsError } = await supabase
    .from('posts')
    .select('id, created_at, media_url, thumbnail_url, content, author_id')
    .limit(5)
    .order('created_at', { ascending: false });
    
  if (postsError) {
    console.log('❌ Posts Error:', postsError.message);
  } else {
    console.log(`✅ Found ${posts?.length || 0} recent posts`);
    if (posts?.length > 0) {
      console.log('\n📱 Recent posts:');
      posts.forEach(post => {
        console.log(`  - ID: ${post.id}`);
        console.log(`    Created: ${post.created_at}`);
        console.log(`    Has media: ${!!post.media_url}`);
        console.log(`    Has thumbnail: ${!!post.thumbnail_url}`);
        console.log(`    Content: ${post.content?.substring(0, 50) || 'No content'}...`);
      });
    }
  }
  
  // Check storage buckets
  const { data: postsBucket, error: postsBucketError } = await supabase
    .storage
    .from('posts')
    .list('', { limit: 5 });
    
  if (postsBucketError) {
    console.log('\n❌ Posts bucket error:', postsBucketError.message);
  } else {
    console.log(`\n✅ Posts bucket has ${postsBucket?.length || 0} files`);
  }
  
  // Check profiles
  if (session?.user) {
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', session.user.id)
      .single();
      
    if (profileError) {
      console.log('\n❌ Profile Error:', profileError.message);
    } else {
      console.log('\n✅ Profile found:', profile?.username || 'No username');
    }
  }
}

checkSetup().catch(console.error);