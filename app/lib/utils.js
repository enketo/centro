const crypto = require( 'crypto' );
//const debug = require( 'debug' )( 'utils' );

function _md5( message ) {
    let hash = crypto.createHash( 'md5' );
    hash.update( message );
    return hash.digest( 'hex' );
}

/**
 * Checks that a value taken from the URL is a single file or folder name,
 * so joining it to the form storage path can't point outside of it.
 * Express decodes route parameters, so an encoded slash (%2F) arrives here as "/".
 *
 * @param {string} name - value to check
 * @return {boolean} whether the name is safe to use
 */
function _isSafePathSegment( name ) {
    return typeof name === 'string' &&
        name !== '' &&
        name !== '.' &&
        name !== '..' &&
        !/[/\\\0]/.test( name );
}

module.exports = {
    md5: _md5,
    isSafePathSegment: _isSafePathSegment
};