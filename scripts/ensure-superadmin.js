require('dotenv').config({ path: '.env.local' });
const bcrypt = require('bcryptjs');
const knexConfig = require('../knexfile.js');
const knex = require('knex')(knexConfig);

async function ensureSuperAdmin() {
  try {
    console.log('[Script] Verifying Super Admin account in PostgreSQL...');

    // 1. Ensure superAdmin role exists
    let superAdminRole = await knex('roles').where({ code: 'superAdmin' }).first();
    if (!superAdminRole) {
      const [newRole] = await knex('roles')
        .insert({
          code: 'superAdmin',
          name: 'Super Admin',
          description: 'Global system administrator'
        })
        .returning('*');
      superAdminRole = newRole;
      console.log('[Script] Created superAdmin role.');
    }

    // 2. Ensure default organization exists
    let org = await knex('organizations').where({ slug: 'dialedin' }).first();
    if (!org) {
      org = await knex('organizations').first();
    }
    if (!org) {
      const [newOrg] = await knex('organizations')
        .insert({
          slug: 'system_default',
          name: 'System Default'
        })
        .returning('*');
      org = newOrg;
    }

    const email = 'kotavenkatesh2002@gmail.com';
    const name = 'Venkatesh';
    const plainPassword = 'venkatesh@admin';

    // 3. Check if account already exists
    const existingUser = await knex('users').where({ email }).first();

    if (existingUser) {
      console.log(`[Script] Super Admin account (${email}) already exists with ID: ${existingUser.id}`);
      if (existingUser.role_id !== superAdminRole.id) {
        await knex('users').where({ id: existingUser.id }).update({ role_id: superAdminRole.id });
        console.log('[Script] Updated existing user role to superAdmin.');
      }
    } else {
      console.log(`[Script] Creating permanent Super Admin account: ${email}`);
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(plainPassword, salt);

      const [newUser] = await knex('users')
        .insert({
          name,
          email,
          password_hash: passwordHash,
          role_id: superAdminRole.id,
          organization_id: org.id
        })
        .returning('*');

      console.log(`[Script] Super Admin account created successfully! (ID: ${newUser.id})`);
    }

    console.log('[Script] Super Admin provisioning complete.');
  } catch (error) {
    console.error('[Script] Error ensuring super admin:', error);
    process.exitCode = 1;
  } finally {
    await knex.destroy();
  }
}

ensureSuperAdmin();
