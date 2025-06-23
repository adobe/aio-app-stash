const fetch = require('node-fetch')
const { Core, Files } = require('@adobe/aio-sdk')

const { errorResponse, getBearerToken, stringParameters, checkMissingRequestInputs } = require('../utils')


async function main (params) {
  const logger = console // Core.Logger('main', { level: params.LOG_LEVEL || 'info' })

  try {
    logger.debug(stringParameters(params))

    // check for missing request input parameters and headers
    const requiredParams = ['owNamespace', 'owAuth']
    const requiredHeaders = []
    const errorMessage = checkMissingRequestInputs(params, requiredParams, requiredHeaders)
    if (errorMessage) {
      // return and log client errors
      return errorResponse(400, errorMessage, logger)
    }

    const filePath = params.path || '/'
    const page = parseInt(params.page) || 0
    const pageSize = parseInt(params.pageSize) || 20

    // extract the user Bearer token from the Authorization header
    // const token = getBearerToken(params)
    const auth = params.owAuth
    const namespace = params.owNamespace

    logger.debug('namespace: ', namespace)
    logger.debug('auth: ', auth)

    const files = await Files.init({ ow: { namespace, auth } })  
  
    const pathList = await files.list(filePath)

    // Sort files by name
    const sortedFiles = pathList.sort((a, b) => new Date(b.lastModified) - new Date(a.lastModified))
    
    // Calculate pagination
    const startIndex = page * pageSize
    const endIndex = startIndex + pageSize
    const paginatedFiles = sortedFiles.slice(startIndex, endIndex)

    let fileTree = [];
    let level = {fileTree};
    paginatedFiles.forEach(fileInfo => {
      const pathParts = fileInfo.name.split('/')
      const fileName = pathParts.slice().pop()
      pathParts.reduce((r, name, i, a) => {
        if(!r[name]) {
          r[name] = {fileTree: []}
          let newFileNode = { name, children: r[name].fileTree }
          if (i === a.length - 1 ) { 
            // leaf node, just put the whole object here
            newFileNode = fileInfo
            newFileNode.basename = name
          }
          r.fileTree.push(newFileNode)
        }
        return r[name]
      }, level)
    })

    // keyed-tree component expects certain values ( key, modified, size)
    const fileList = paginatedFiles.map(fileInfo => {
      const item = { 
        key: fileInfo.name,
        modified: new Date(fileInfo.lastModified).getTime(),
        size: fileInfo.contentLength,
        ...fileInfo }
      return item
    })

    const response = {
      statusCode: 200,
      body: { 
        message: 'success', 
        fileList, 
        fileTree,
        total: sortedFiles.length,
        page,
        pageSize
      }
    }

    return response

  } catch (error) {
    // log any server errors
    logger.error(error)
    // return with 500
    return errorResponse(500, 'server error', logger)
  }
}

exports.main = main
