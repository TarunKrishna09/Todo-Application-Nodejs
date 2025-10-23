const express = require('express')
const path = require('path')
const {open} = require('sqlite')

const sqlite3 = require('sqlite3')
const format = require('date-fns/format')
const isMatch = require('date-fns/isMatch')

var isValid = require('date-fns/isValid')

const app = express()

app.use(express.json())

const initializeDBServer = async () => {
  try {
    db = await open({
      filename: path.join(__dirname, 'todoApplication.db'),
      driver: sqlite3.Database,
    })

    app.listen(3000, () => {
      console.log(`Server is running at port:3000`)
    })
  } catch (e) {
    console.log(e.message)
    process.exit(1)
  }
}

initializeDBServer()

const hasPriorityAndStatusProperty = requestQuery => {
  return (
    requestQuery.priority !== undefined && requestQuery.status !== undefined
  )
}

const hasPriorityProperty = requestQuery => {
  return requestQuery.priority !== undefined
}

const hasStatusProperty = requestQuery => {
  return requestQuery.status !== undefined
}

const hasCategoryAndStatusProperty = requestQuery => {
  return (
    requestQuery.category !== undefined && requestQuery.status !== undefined
  )
}

const hasCategoryAndPriorityProperty = requestQuery => {
  return (
    requestQuery.category !== undefined && requestQuery.priority !== undefined
  )
}

const hasCategoryProperty = requestQuery => {
  return requestQuery.category !== undefined
}

const hasSearchProperty = requestQuery => {
  return requestQuery.search !== undefined
}

const outputResult = dbObject => {
  return {
    id: dbObject.id,
    todo: dbObject.todo,
    priority: dbObject.priority,
    category: dbObject.category,
    status: dbObject.status,
    dueDate: dbObject.due_date,
  }
}

app.get('/todos/', async (request, response) => {
  let getTodoQuery = ''

  const {search_q = '', priority, category, status} = request.query

  switch (true) {
    case hasPriorityAndStatusProperty(request.query):
      if (priority === 'HIGH' || priority === 'LOW' || priority === 'MEDIUM') {
        if (
          status === 'TO DO' ||
          status === 'IN PROGRESS' ||
          status === 'DONE'
        ) {
          getTodoQuery = `Select * from todo where status = '${status}' and priority = '${priority}';`
          const res = await db.all(getTodoQuery)
          response.send(res.map(each => outputResult(each)))
        } else {
          response.status(400)
          response.send('Invalid Todo Status')
        }
      } else {
        response.status(400)
        response.send('Invalid Todo Priority')
      }
      break

    case hasCategoryAndStatusProperty(request.query):
      if (
        category === 'WORK' ||
        category === 'HOME' ||
        category === 'LEARNING'
      ) {
        if (
          status === 'TO DO' ||
          status === 'IN PROGRESS' ||
          status === 'DONE'
        ) {
          getTodoQuery = `Select * from todo where status = '${status}' and category = '${category}';`
          const res = await db.all(getTodoQuery)
          response.send(res.map(each => outputResult(each)))
        } else {
          response.status(400)
          response.send('Invalid Todo Status')
        }
      } else {
        response.status(400)
        response.send('Invalid Todo Category')
      }
      break

    case hasCategoryAndPriorityProperty(request.query):
      if (
        category === 'WORK' ||
        category === 'HOME' ||
        category === 'LEARNING'
      ) {
        if (
          priority === 'LOW' ||
          priority === 'MEDIUM' ||
          priority === 'HIGH'
        ) {
          getTodoQuery = `Select * from todo where category = '${category}' and priority = '${priority}';`
          const res = await db.all(getTodoQuery)
          response.send(res.map(each => outputResult(each)))
        } else {
          response.status(400)
          response.send('Invalid Todo Priority')
        }
      } else {
        response.status(400)
        response.send('Invalid Todo Category')
      }
      break

    case hasCategoryProperty(request.query):
      if (
        category === 'WORK' ||
        category === 'HOME' ||
        category === 'LEARNING'
      ) {
        getTodoQuery = `Select * from todo where category='${category}';`
        const res = await db.all(getTodoQuery)
        response.send(res.map(each => outputResult(each)))
      } else {
        response.status(400)
        response.send('Invalid Todo Category')
      }
      break

    case hasPriorityProperty(request.query):
      if (priority === 'LOW' || priority === 'MEDIUM' || priority === 'HIGH') {
        getTodoQuery = `Select * from todo where priority='${priority}';`
        const res = await db.all(getTodoQuery)
        response.send(res.map(each => outputResult(each)))
      } else {
        response.status(400)
        response.send('Invalid Todo Priority')
      }
      break

    case hasStatusProperty(request.query):
      if (status === 'TO DO' || status === 'IN PROGRESS' || status === 'DONE') {
        getTodoQuery = `Select * from todo where status = '${status}';`
        const res = await db.all(getTodoQuery)
        response.send(res.map(each => outputResult(each)))
      } else {
        response.status(400)
        response.send('Invalid Todo Status')
      }
      break

    case hasSearchProperty(request.query):
      getTodoQuery = `Select * from todo where todo LIKE '%${search_q}%';`
      const res = await db.all(getTodoQuery)
      response.send(res.map(each => outputResult(each)))
      break

    default:
      getTodoQuery = `SELECT * FROM todo;`
      const resDefault = await db.all(getTodoQuery)
      response.send(resDefault.map(each => outputResult(each)))
      break
  }
})

app.get("/todos/:todoId/", async (request, response) => {
  const { todoId } = request.params;

  const getTodoQuery = `SELECT * FROM todo WHERE id = ${todoId};`;

  const res = await db.get(getTodoQuery);

  response.send(outputResult(res));
});


app.get('/agenda/', async (request, response) => {
  const {date} = request.query
  if (isMatch(date, 'yyyy-MM-dd')) {
    const newDate = format(new Date(date), 'yyyy-MM-dd')

    const getTodoQuery = `Select * from  todo where due_date='${newDate}';`

    const res = await db.all(getTodoQuery)

    response.send(res.map(each => outputResult(each)))
  } else {
    response.status(400)
    response.send('Invalid Due Date')
  }
})

app.post('/todos/', async (request, response) => {
  const {id, todo, priority, status, category, dueDate} = request.body

  if (priority === 'HIGH' || priority === 'MEDIUM' || priority === 'LOW') {
    if (status === 'TO DO' || status === 'IN PROGRESS' || status === 'DONE') {
      if (
        category === 'WORK' ||
        category === 'HOME' ||
        category === 'LEARNING'
      ) {
        if (isMatch(dueDate, 'yyyy-MM-dd')) {
          const newDate = format(new Date(dueDate), 'yyyy-MM-dd')

          const postTodoQuery = `
            INSERT INTO todo (id, todo, priority, status, category, due_date)
            VALUES (${id}, '${todo}', '${priority}', '${status}', '${category}', '${newDate}');
          `

          await db.run(postTodoQuery)
          response.send('Todo Successfully Added')
        } else {
          response.status(400)
          response.send('Invalid Due Date')
        }
      } else {
        response.status(400)
        response.send('Invalid Todo Category')
      }
    } else {
      response.status(400)
      response.send('Invalid Todo Status')
    }
  } else {
    response.status(400)
    response.send('Invalid Todo Priority')
  }
})

app.delete('/todos/:todoId/', async (request, response) => {
  const {todoId} = request.params

  const deleteTodoQuery = `Delete from todo where id=${todoId};`

  await db.run(deleteTodoQuery)
  response.send('Todo Deleted')
})

app.put('/todos/:todoId/', async (request, response) => {
  const {todoId} = request.params
  const requestBody = request.body

  let updateColumn = ''

  if (requestBody.todo !== undefined) {
    updateColumn = 'Todo'
    const updateTodoQuery = `
      UPDATE todo
      SET todo = '${requestBody.todo}'
      WHERE id = ${todoId};`
    await db.run(updateTodoQuery)
    response.send(`${updateColumn} Updated`)
  } else if (requestBody.status !== undefined) {
    const {status} = requestBody
    if (status === 'TO DO' || status === 'IN PROGRESS' || status === 'DONE') {
      updateColumn = 'Status'
      const updateStatusQuery = `
        UPDATE todo
        SET status = '${status}'
        WHERE id = ${todoId};`
      await db.run(updateStatusQuery)
      response.send(`${updateColumn} Updated`)
    } else {
      response.status(400)
      response.send('Invalid Todo Status')
    }
  } else if (requestBody.priority !== undefined) {
    const {priority} = requestBody
    if (priority === 'HIGH' || priority === 'MEDIUM' || priority === 'LOW') {
      updateColumn = 'Priority'
      const updatePriorityQuery = `
        UPDATE todo
        SET priority = '${priority}'
        WHERE id = ${todoId};`
      await db.run(updatePriorityQuery)
      response.send(`${updateColumn} Updated`)
    } else {
      response.status(400)
      response.send('Invalid Todo Priority')
    }
  } else if (requestBody.category !== undefined) {
    const {category} = requestBody
    if (category === 'WORK' || category === 'HOME' || category === 'LEARNING') {
      updateColumn = 'Category'
      const updateCategoryQuery = `
        UPDATE todo
        SET category = '${category}'
        WHERE id = ${todoId};`
      await db.run(updateCategoryQuery)
      response.send(`${updateColumn} Updated`)
    } else {
      response.status(400)
      response.send('Invalid Todo Category')
    }
  } else if (requestBody.dueDate !== undefined) {
    const {dueDate} = requestBody
    if (isMatch(dueDate, 'yyyy-MM-dd')) {
      const newDate = format(new Date(dueDate), 'yyyy-MM-dd')
      updateColumn = 'Due Date'
      const updateDueDateQuery = `
        UPDATE todo
        SET due_date = '${newDate}'
        WHERE id = ${todoId};`
      await db.run(updateDueDateQuery)
      response.send(`${updateColumn} Updated`)
    } else {
      response.status(400)
      response.send('Invalid Due Date')
    }
  }
})

module.exports = app
