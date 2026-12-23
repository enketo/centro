'use strict';

const router = require( 'express' ).Router();
const fs = require( 'fs' );
//const debug = require( 'debug' )( 'form controller' );
const manifest = require( '../models/formManifest' );
const path = require( 'path' );
const utils = require( '../lib/utils' );
const formStoragePath = path.resolve( __dirname, '../../storage/forms' );

module.exports = function( app ) {
    app.use( '/form', router );
};

function _getNotFoundError() {
    const error = new Error( 'Not Found' );
    error.status = 404;
    return error;
}

function _toNotFoundError( error ) {
    const notFoundCodes = [ 'ENOENT', 'ENOTDIR', 'EISDIR', 'ENAMETOOLONG' ];

    return !error || notFoundCodes.includes( error.code ) ? _getNotFoundError() : error;
}

function _streamFile( filePath, type, res, next ) {
    fs.createReadStream( filePath )
        .on( 'open', () => res.type( type ) )
        .on( 'error', error => {
            // A folder opens fine and only fails when it's read
            if ( !res.headersSent ) {
                res.removeHeader( 'Content-Type' );
            }
            next( _toNotFoundError( error ) );
        } )
        .pipe( res );
}

router
    .param( 'formId', ( req, res, next, id ) => {
        if ( !utils.isSafePathSegment( id ) ) {
            return next( _getNotFoundError() );
        }
        req.formId = id;
        next();
    } )
    .param( 'filename', ( req, res, next, id ) => {
        if ( !utils.isSafePathSegment( id ) ) {
            return next( _getNotFoundError() );
        }
        req.filename = id;
        next();
    } );

router
    .get( '*', function( req, res, next ) {
        // console.log( 'xform/media Authorization request header', req.headers.authorization );
        next();
    } )
    .get( '/:formId/form.xml', ( req, res, next ) => {
        _streamFile( path.join( formStoragePath, req.formId + '.xml' ), 'text/xml', res, next );
    } )
    .get( '/:formId/manifest.xml', ( req, res, next ) => {
        manifest.get( req.formId, req.protocol + '://' + req.headers.host )
            .then( manifest => {
                res.type( 'text/xml' );
                res.send( manifest.toString() );
            } )
            // the manifest model rejects with no error when the media folder is empty
            .catch( error => next( _toNotFoundError( error ) ) );
    } )
    .get( '/:formId/media/:filename', ( req, res, next ) => {
        _streamFile( path.join( formStoragePath, req.formId + '-media', req.filename ), req.filename, res, next );
    } );