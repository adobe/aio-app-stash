import React from 'react'
import PropTypes from 'prop-types'
import TreeNode from './TreeNode'

function FileTree(props) {
  const { data, onFileSelected } = props

  if (!data) {
    return null
  }

  return (
    <div>
      <TreeNode 
        node={data} 
        onFileSelected={onFileSelected}
      />
    </div>
  )
}

FileTree.propTypes = {
  data: PropTypes.object,
  onFileSelected: PropTypes.func
}

export default FileTree 